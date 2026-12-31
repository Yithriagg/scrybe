//! Reads the champion select session into the few fields the app uses.
//!
//! The session payload is undocumented and changes with client patches: every field is read
//! defensively, and only a missing team is an error. Player identities are never copied.

use std::collections::{HashMap, HashSet};

use serde::Serialize;
use serde_json::Value;

/// One seat of a team, as the UI needs it.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Seat {
    pub cell_id: i64,
    /// Champion shown in the seat (0 = none). For allies it can be a hover, see `locked`.
    pub champion_id: i64,
    /// True once the pick is locked in.
    pub locked: bool,
    /// Champion the player declared before their turn (0 = none). Allies only.
    pub intent_id: i64,
    /// `top`, `jungle`, `middle`, `bottom`, `utility`, or `None` in blind or custom games.
    pub position: Option<String>,
    pub spell1_id: i64,
    pub spell2_id: i64,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ChampSelect {
    pub local_cell_id: i64,
    pub my_team: Vec<Seat>,
    pub their_team: Vec<Seat>,
    pub my_bans: Vec<i64>,
    pub their_bans: Vec<i64>,
    /// `PLANNING`, `BAN_PICK`, `FINALIZATION`… (display only).
    pub timer_phase: String,
    /// Time left in the current timer phase when the session was read, in milliseconds.
    pub time_left_ms: i64,
    pub is_custom_game: bool,
    pub queue_id: i64,
    /// Everyone picks at the same time (blind pick, ARAM): the enemies stay hidden until the
    /// loading screen, so their seats always show 0.
    pub blind: bool,
}

fn int(value: &Value, key: &str) -> i64 {
    match &value[key] {
        Value::Number(n) => n.as_i64().unwrap_or(0),
        Value::String(s) => s.parse().unwrap_or(0),
        _ => 0,
    }
}

fn text(value: &Value, key: &str) -> String {
    value[key].as_str().unwrap_or_default().to_owned()
}

/// Pick actions per cell: `true` when completed.
fn pick_actions(session: &Value) -> HashMap<i64, bool> {
    let mut picks = HashMap::new();
    for action in session["actions"]
        .as_array()
        .into_iter()
        .flatten()
        .flat_map(|turn| turn.as_array().into_iter().flatten())
    {
        if action["type"].as_str() == Some("pick") {
            let done = action["completed"].as_bool().unwrap_or(false);
            let entry = picks.entry(int(action, "actorCellId")).or_insert(false);
            *entry |= done;
        }
    }
    picks
}

fn seats(session: &Value, key: &str, picks: &HashMap<i64, bool>) -> Result<Vec<Seat>, String> {
    let team = session[key]
        .as_array()
        .ok_or_else(|| format!("session without {key}"))?;
    Ok(team
        .iter()
        .map(|player| {
            let cell_id = int(player, "cellId");
            let champion_id = int(player, "championId").max(0);
            let position = Some(text(player, "assignedPosition")).filter(|p| !p.is_empty());
            Seat {
                cell_id,
                champion_id,
                // Without a pick action for this cell (some modes), a shown champion is final.
                locked: champion_id > 0 && picks.get(&cell_id).copied().unwrap_or(true),
                intent_id: int(player, "championPickIntent").max(0),
                position,
                spell1_id: int(player, "spell1Id"),
                spell2_id: int(player, "spell2Id"),
            }
        })
        .collect())
}

/// Bans come from the completed ban actions, or from `bans` in modes without actions.
fn bans(session: &Value) -> (Vec<i64>, Vec<i64>) {
    let (mut mine, mut theirs) = (Vec::new(), Vec::new());
    let actions = session["actions"]
        .as_array()
        .into_iter()
        .flatten()
        .flat_map(|turn| turn.as_array().into_iter().flatten());
    for action in actions {
        let id = int(action, "championId");
        if action["type"].as_str() == Some("ban")
            && action["completed"].as_bool() == Some(true)
            && id > 0
        {
            if action["isAllyAction"].as_bool().unwrap_or(false) {
                mine.push(id);
            } else {
                theirs.push(id);
            }
        }
    }
    let from_list = |key: &str| -> Vec<i64> {
        session["bans"][key]
            .as_array()
            .into_iter()
            .flatten()
            .filter_map(Value::as_i64)
            .filter(|id| *id > 0)
            .collect()
    };
    if mine.is_empty() {
        mine = from_list("myTeamBans");
    }
    if theirs.is_empty() {
        theirs = from_list("theirTeamBans");
    }
    let dedupe = |list: Vec<i64>| {
        let mut seen = HashSet::new();
        list.into_iter()
            .filter(|id| seen.insert(*id))
            .collect::<Vec<_>>()
    };
    (dedupe(mine), dedupe(theirs))
}

pub fn parse(session: &Value) -> Result<ChampSelect, String> {
    if !session.is_object() {
        return Err("session is not an object".into());
    }
    let picks = pick_actions(session);
    let (my_bans, their_bans) = bans(session);
    Ok(ChampSelect {
        local_cell_id: int(session, "localPlayerCellId"),
        my_team: seats(session, "myTeam", &picks)?,
        their_team: seats(session, "theirTeam", &picks)?,
        my_bans,
        their_bans,
        timer_phase: text(&session["timer"], "phase"),
        time_left_ms: int(&session["timer"], "adjustedTimeLeftInPhase").max(0),
        is_custom_game: session["isCustomGame"].as_bool().unwrap_or(false),
        queue_id: int(session, "queueId"),
        blind: session["hasSimultaneousPicks"].as_bool().unwrap_or(false),
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn fixture(name: &str) -> Value {
        let path = format!("{}/../fixtures/{name}", env!("CARGO_MANIFEST_DIR"));
        serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap()
    }

    #[test]
    fn reads_the_real_custom_game_session() {
        let select = parse(&fixture("champ-select-custom-solo.json")).unwrap();
        assert_eq!(select.local_cell_id, 0);
        assert_eq!(select.my_team.len(), 1);
        let me = &select.my_team[0];
        assert_eq!(
            (me.champion_id, me.locked, me.position.as_deref()),
            (45, true, Some("top"))
        );
        assert_eq!((me.spell1_id, me.spell2_id), (14, 4));
        assert_eq!(select.their_team[0].champion_id, 0);
        assert_eq!(select.their_team[0].position, None);
        assert!(select.is_custom_game);
        assert!(select.blind);
        assert_eq!(select.timer_phase, "FINALIZATION");
        assert_eq!(select.time_left_ms, 10000);
    }

    #[test]
    fn reads_a_draft_with_hovers_and_bans() {
        let select = parse(&fixture("champ-select-draft-synthetic.json")).unwrap();
        assert_eq!(select.my_team.len(), 5);
        assert_eq!(select.their_team.len(), 5);
        let me = select
            .my_team
            .iter()
            .find(|s| s.cell_id == select.local_cell_id)
            .unwrap();
        assert_eq!(
            (me.champion_id, me.locked),
            (83, false),
            "a hover is not locked"
        );
        assert_eq!(select.my_bans, vec![39, 23]);
        assert_eq!(select.their_bans, vec![92, 58]);
        assert!(select
            .their_team
            .iter()
            .filter(|s| s.champion_id > 0)
            .all(|s| s.locked));
    }

    #[test]
    fn survives_odd_shapes() {
        assert!(parse(&json!([])).is_err());
        assert!(parse(&json!({ "myTeam": [] })).is_err());
        let select = parse(&json!({
            "myTeam": [{ "cellId": "3", "championId": -1, "assignedPosition": null }],
            "theirTeam": [],
            "bans": { "myTeamBans": [-1, 7, 7], "theirTeamBans": "oops" }
        }))
        .unwrap();
        assert_eq!(select.my_team[0].cell_id, 3);
        assert_eq!(select.my_team[0].champion_id, 0);
        assert_eq!(select.my_bans, vec![7]);
        assert!(select.their_bans.is_empty());
    }
}
