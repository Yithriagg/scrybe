//! "Appliquer dans le client" (SPEC §7, LCU.md §3 and §5): the app's own rune page, its own item
//! set and the summoner spells. Nothing else of the user's is ever written.
//!
//! The decisions (which page, which sets) are pure functions, tested below. `apply` does the calls.

use std::sync::LazyLock;

use regex::Regex;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};

use super::client::{LcuClient, LcuError};
use super::credentials;
use crate::journal::Journal;
use crate::key_param;

pub const PAGE_NAME: &str = "Grimoire";
pub const ITEM_SET_PREFIX: &str = "Grimoire – ";
const SUMMONERS_RIFT: i64 = 11;
/// No writes at all while a game is starting or running (LCU.md §5).
const IN_GAME: [&str; 4] = ["GameStart", "InProgress", "Reconnect", "WaitingForStats"];

/// Account, summoner and match ids; rune, item and page ids are shorter or harmless.
static LONG_NUMBER: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"\d{7,}").unwrap());

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RunePage {
    pub primary_style_id: i64,
    pub sub_style_id: i64,
    pub selected_perk_ids: Vec<i64>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct Block {
    #[serde(rename = "type")]
    pub kind: String,
    pub items: Vec<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ItemSet {
    pub champion_key: i64,
    pub title: String,
    pub blocks: Vec<Block>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Spells {
    pub spell1_id: i64,
    pub spell2_id: i64,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PushRequest {
    pub runes: Option<RunePage>,
    /// A page the user agreed to replace, after a `NeedSlot` answer.
    pub replace_page_id: Option<i64>,
    pub item_set: Option<ItemSet>,
    pub spells: Option<Spells>,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct PageInfo {
    pub id: i64,
    pub name: String,
}

/// The outcome of one part, with a message key for the UI (`key|name=value`, read by
/// `fromBackend` in src/lib/i18n.svelte.ts).
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(tag = "status", rename_all = "camelCase")]
pub enum PartResult {
    Done {
        message: String,
    },
    Error {
        message: String,
    },
    /// Every rune page slot is used: the user must choose a page to replace.
    NeedSlot {
        pages: Vec<PageInfo>,
    },
}

#[derive(Debug, Clone, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PushReport {
    pub runes: Option<PartResult>,
    pub item_set: Option<PartResult>,
    pub spells: Option<PartResult>,
}

// ---- Pure decisions --------------------------------------------------------------------------

#[derive(Debug, PartialEq)]
pub enum RuneAction {
    /// Our "Grimoire" page exists: update it.
    Update(i64),
    /// A slot is free: create our page.
    Create,
    /// The user chose this page to become "Grimoire".
    Replace(i64),
    AskSlot(Vec<PageInfo>),
    /// With the reason, a message key.
    Refuse(String),
}

fn editable_pages(pages: &Value) -> Vec<PageInfo> {
    pages
        .as_array()
        .into_iter()
        .flatten()
        .filter(|p| p["isEditable"].as_bool() == Some(true))
        .filter_map(|p| {
            Some(PageInfo {
                id: p["id"].as_i64()?,
                name: p["name"].as_str().unwrap_or_default().to_owned(),
            })
        })
        .collect()
}

/// `owned` is `ownedPageCount` from the perks inventory: how many editable pages fit.
pub fn rune_action(pages: &Value, owned: Option<i64>, replace: Option<i64>) -> RuneAction {
    let editable = editable_pages(pages);
    if let Some(page) = editable.iter().find(|p| p.name == PAGE_NAME) {
        return RuneAction::Update(page.id);
    }
    if let Some(id) = replace {
        return if editable.iter().any(|p| p.id == id) {
            RuneAction::Replace(id)
        } else {
            RuneAction::Refuse("backend.reason.pageGone".into())
        };
    }
    match owned {
        Some(owned) if (editable.len() as i64) >= owned => RuneAction::AskSlot(editable),
        _ => RuneAction::Create,
    }
}

pub fn page_body(page: &RunePage, id: Option<i64>) -> Value {
    let mut body = json!({
        "name": PAGE_NAME,
        "primaryStyleId": page.primary_style_id,
        "subStyleId": page.sub_style_id,
        "selectedPerkIds": page.selected_perk_ids,
        "current": true,
    });
    if let Some(id) = id {
        body["id"] = json!(id);
    }
    body
}

/// A page may lack runes: 0 holds their place, and the user finishes it in the client.
fn is_incomplete(page: &RunePage) -> bool {
    page.selected_perk_ids.contains(&0)
}

/// Whether the client holds the runes sent. It may write the missing ones its own way.
fn same_perks(page: &RunePage, held: &[i64]) -> bool {
    if is_incomplete(page) {
        let known = |perks: &[i64]| perks.iter().copied().filter(|p| *p > 0).collect::<Vec<_>>();
        return known(&page.selected_perk_ids) == known(held);
    }
    page.selected_perk_ids == held
}

fn is_ours_for(set: &Value, champion_key: i64) -> bool {
    set["title"]
        .as_str()
        .is_some_and(|t| t.starts_with(ITEM_SET_PREFIX))
        && set["associatedChampions"]
            .as_array()
            .is_some_and(|c| c.iter().any(|k| k.as_i64() == Some(champion_key)))
}

pub fn item_set_json(set: &ItemSet) -> Value {
    let blocks: Vec<Value> = set
        .blocks
        .iter()
        .map(|b| {
            json!({
                "type": b.kind,
                "items": b.items.iter().map(|id| json!({ "id": id, "count": 1 })).collect::<Vec<_>>(),
                "showIfSummonerSpell": "",
                "hideIfSummonerSpell": "",
            })
        })
        .collect();
    json!({
        "title": set.title,
        "type": "custom",
        "map": "any",
        "mode": "any",
        "priority": false,
        "sortrank": 0,
        "startedFrom": "blank",
        "associatedChampions": [set.champion_key],
        "associatedMaps": [SUMMONERS_RIFT],
        "blocks": blocks,
        "preferredItemSlots": [],
        // Stable per champion: our set for a champion is always the same one.
        "uid": format!("6772696d-6f69-7265-0000-{:012x}", set.champion_key.max(0)),
    })
}

/// The whole collection with our set for that champion replaced. Every other set is kept as is.
/// Returns the new collection and how many of the user's other sets it holds. Errors are
/// reason keys.
pub fn merge_item_sets(collection: &Value, set: &ItemSet) -> Result<(Value, usize), String> {
    let sets = collection["itemSets"]
        .as_array()
        .ok_or("backend.reason.unexpectedItemSets")?;
    if !set.title.starts_with(ITEM_SET_PREFIX) {
        return Err("backend.reason.badSetTitle".into());
    }
    let mut kept: Vec<Value> = sets
        .iter()
        .filter(|s| !is_ours_for(s, set.champion_key))
        .cloned()
        .collect();
    let others = kept.len();
    kept.push(item_set_json(set));
    let mut merged = collection.clone();
    merged["itemSets"] = Value::Array(kept);
    Ok((merged, others))
}

/// Titles of the sets that are not ours, sorted: they must be the same after a write.
fn other_titles<'a>(collection: &'a Value, set: &ItemSet) -> Vec<&'a str> {
    let mut titles: Vec<&str> = collection["itemSets"]
        .as_array()
        .into_iter()
        .flatten()
        .filter(|s| !is_ours_for(s, set.champion_key))
        .map(|s| s["title"].as_str().unwrap_or_default())
        .collect();
    titles.sort_unstable();
    titles
}

// ---- Calls to the client ---------------------------------------------------------------------

struct Session<'a> {
    client: LcuClient,
    journal: &'a Journal,
}

impl Session<'_> {
    /// Errors here and below are reason keys (`backend.reason.*`); details go to the journal.
    async fn get(&self, path: &str) -> Result<Value, String> {
        self.get_as(path, path).await
    }

    /// `get` for a path holding an identifier: the journal sees `log_path` instead.
    async fn get_as(&self, path: &str, log_path: &str) -> Result<Value, String> {
        self.client
            .get(path)
            .await
            .map_err(|e| self.fail(path, log_path, e))?
            .ok_or_else(|| {
                self.journal.note(&format!("push {log_path}: empty answer"));
                "backend.reason.noAnswer".to_owned()
            })
    }

    /// `log_path` hides identifiers that appear in some paths (the summoner id).
    async fn send(
        &self,
        method: reqwest::Method,
        path: &str,
        log_path: &str,
        body: &Value,
    ) -> Result<Option<Value>, String> {
        self.send_as(method, path, log_path, body, body).await
    }

    /// `send` when the journal must not see the whole body: it records `log_body`.
    async fn send_as(
        &self,
        method: reqwest::Method,
        path: &str,
        log_path: &str,
        body: &Value,
        log_body: &Value,
    ) -> Result<Option<Value>, String> {
        self.journal.record(method.as_str(), log_path, log_body);
        self.client
            .send(method, path, body)
            .await
            .map_err(|e| self.fail(path, log_path, e))
    }

    /// Notes the error in the journal, with `path` (which may hold the summoner id) shown as
    /// `log_path`, and returns its reason key.
    fn fail(&self, path: &str, log_path: &str, error: LcuError) -> String {
        // The client's own words may quote an account or a summoner id.
        let text = LONG_NUMBER
            .replace_all(&error.to_string().replace(path, log_path), "<number>")
            .into_owned();
        self.journal.note(&format!("push {log_path}: {text}"));
        match error {
            LcuError::Offline(_) => "backend.reason.offline".into(),
            LcuError::Unexpected(_) => "backend.reason.refused".into(),
        }
    }

    async fn runes(&self, page: &RunePage, replace: Option<i64>) -> PartResult {
        match self.try_runes(page, replace).await {
            Ok(result) => result,
            Err(message) if is_incomplete(page) && message == "backend.reason.refused" => {
                PartResult::Error {
                    message: "backend.push.runesFailed|reason=backend.reason.incompletePage".into(),
                }
            }
            Err(message) => PartResult::Error {
                message: format!("backend.push.runesFailed|reason={message}"),
            },
        }
    }

    async fn try_runes(&self, page: &RunePage, replace: Option<i64>) -> Result<PartResult, String> {
        if page.selected_perk_ids.len() != 9 {
            return Err("backend.reason.refused".into());
        }
        let pages = self.get("/lol-perks/v1/pages").await?;
        let owned = self
            .client
            .get("/lol-perks/v1/inventory")
            .await
            .ok()
            .flatten()
            .and_then(|v| v["ownedPageCount"].as_i64());
        let id = match rune_action(&pages, owned, replace) {
            RuneAction::Update(id) | RuneAction::Replace(id) => {
                let path = format!("/lol-perks/v1/pages/{id}");
                self.send(
                    reqwest::Method::PUT,
                    &path,
                    &path,
                    &page_body(page, Some(id)),
                )
                .await?;
                id
            }
            RuneAction::Create => {
                let created = self
                    .send(
                        reqwest::Method::POST,
                        "/lol-perks/v1/pages",
                        "/lol-perks/v1/pages",
                        &page_body(page, None),
                    )
                    .await?;
                match created.and_then(|v| v["id"].as_i64()) {
                    Some(id) => id,
                    None => self.find_page().await?,
                }
            }
            RuneAction::AskSlot(pages) => return Ok(PartResult::NeedSlot { pages }),
            RuneAction::Refuse(message) => return Err(message),
        };
        self.send(
            reqwest::Method::PUT,
            "/lol-perks/v1/currentpage",
            "/lol-perks/v1/currentpage",
            &json!(id),
        )
        .await?;
        // Read back what the client really holds.
        let current = self.get("/lol-perks/v1/currentpage").await?;
        let perks: Vec<i64> = current["selectedPerkIds"]
            .as_array()
            .into_iter()
            .flatten()
            .filter_map(Value::as_i64)
            .collect();
        if current["name"].as_str() != Some(PAGE_NAME) || !same_perks(page, &perks) {
            return Err("backend.reason.pageNotKept".into());
        }
        Ok(PartResult::Done {
            message: format!("backend.push.runesDone|page={PAGE_NAME}"),
        })
    }

    async fn find_page(&self) -> Result<i64, String> {
        let pages = self.get("/lol-perks/v1/pages").await?;
        editable_pages(&pages)
            .into_iter()
            .find(|p| p.name == PAGE_NAME)
            .map(|p| p.id)
            .ok_or_else(|| "backend.reason.createdPageMissing".into())
    }

    async fn item_set(&self, set: &ItemSet) -> PartResult {
        match self.try_item_set(set).await {
            Ok(result) => result,
            Err(message) => PartResult::Error {
                message: format!("backend.push.itemSetFailed|reason={message}"),
            },
        }
    }

    async fn try_item_set(&self, set: &ItemSet) -> Result<PartResult, String> {
        let me = self.get("/lol-summoner/v1/current-summoner").await?;
        let summoner = me["summonerId"]
            .as_i64()
            .ok_or("backend.reason.noSummonerId")?;
        let path = format!("/lol-item-sets/v1/item-sets/{summoner}/sets");
        let log_path = "/lol-item-sets/v1/item-sets/<summoner>/sets";
        let collection = self.get_as(&path, log_path).await?;
        let (merged, others) = merge_item_sets(&collection, set)?;
        // The user's own sets stay out of the journal: only ours, and how many others there are.
        let log_body = json!({ "itemSets": [item_set_json(set)], "otherSets": others });
        self.send_as(reqwest::Method::PUT, &path, log_path, &merged, &log_body)
            .await?;
        let after = self.get_as(&path, log_path).await?;
        let sets = after["itemSets"]
            .as_array()
            .ok_or("backend.reason.readBackFailed")?;
        let ours = sets
            .iter()
            .any(|s| is_ours_for(s, set.champion_key) && s["title"].as_str() == Some(&set.title));
        if !ours || other_titles(&after, set) != other_titles(&collection, set) {
            return Err("backend.reason.setsNotKept".into());
        }
        Ok(PartResult::Done {
            message: format!("backend.push.itemSetDone|title={}", key_param(&set.title)),
        })
    }

    async fn spells(&self, spells: &Spells, phase: &str) -> PartResult {
        match self.try_spells(spells, phase).await {
            Ok(result) => result,
            Err(message) => PartResult::Error {
                message: format!("backend.push.spellsFailed|reason={message}"),
            },
        }
    }

    async fn try_spells(&self, spells: &Spells, phase: &str) -> Result<PartResult, String> {
        if phase != "ChampSelect" {
            return Err("backend.reason.spellsOnlyInChampSelect".into());
        }
        let path = "/lol-champ-select/v1/session/my-selection";
        let body = json!({ "spell1Id": spells.spell1_id, "spell2Id": spells.spell2_id });
        self.send(reqwest::Method::PATCH, path, path, &body).await?;
        let session = self.get("/lol-champ-select/v1/session").await?;
        let me = session["localPlayerCellId"].as_i64();
        let seat = session["myTeam"]
            .as_array()
            .into_iter()
            .flatten()
            .find(|s| s["cellId"].as_i64() == me)
            .ok_or("backend.reason.seatMissing")?;
        if seat["spell1Id"].as_i64() != Some(spells.spell1_id)
            || seat["spell2Id"].as_i64() != Some(spells.spell2_id)
        {
            return Err("backend.reason.spellsNotKept".into());
        }
        Ok(PartResult::Done {
            message: "backend.push.spellsDone".into(),
        })
    }
}

/// Applies the requested parts, each on its own: one failing does not stop the others.
/// A refusal of the whole push is a message key.
pub async fn apply(journal: &Journal, request: PushRequest) -> Result<PushReport, String> {
    let found = tauri::async_runtime::spawn_blocking(credentials::find)
        .await
        .ok()
        .flatten();
    let credentials = found.ok_or("backend.push.clientClosed")?;
    let client = LcuClient::new(credentials).map_err(|e| {
        format!(
            "backend.push.unreachable|reason={}",
            key_param(&e.to_string())
        )
    })?;
    let session = Session { client, journal };
    let phase = session
        .get("/lol-gameflow/v1/gameflow-phase")
        .await
        .map_err(|e| format!("backend.push.unreachable|reason={e}"))?;
    let phase = phase.as_str().unwrap_or_default().to_owned();
    if IN_GAME.contains(&phase.as_str()) {
        return Err("backend.push.inGame".into());
    }
    journal.note("push requested by the user");
    let mut report = PushReport::default();
    if let Some(page) = &request.runes {
        report.runes = Some(session.runes(page, request.replace_page_id).await);
    }
    if let Some(set) = &request.item_set {
        report.item_set = Some(session.item_set(set).await);
    }
    if let Some(spells) = &request.spells {
        report.spells = Some(session.spells(spells, &phase).await);
    }
    Ok(report)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn pages() -> Value {
        json!([
            { "id": 1, "name": "Ma page", "isEditable": true },
            { "id": 2, "name": "Précision", "isEditable": false },
            { "id": 3, "name": "Autre", "isEditable": true }
        ])
    }

    #[test]
    fn reuses_our_page_first() {
        let mut list = pages();
        list.as_array_mut()
            .unwrap()
            .push(json!({ "id": 9, "name": "Grimoire", "isEditable": true }));
        assert_eq!(rune_action(&list, Some(3), None), RuneAction::Update(9));
        assert_eq!(rune_action(&list, Some(3), Some(1)), RuneAction::Update(9));
    }

    #[test]
    fn creates_when_a_slot_is_free_and_asks_otherwise() {
        assert_eq!(rune_action(&pages(), Some(3), None), RuneAction::Create);
        assert_eq!(
            rune_action(&pages(), Some(2), None),
            RuneAction::AskSlot(vec![
                PageInfo {
                    id: 1,
                    name: "Ma page".into()
                },
                PageInfo {
                    id: 3,
                    name: "Autre".into()
                },
            ])
        );
        assert_eq!(rune_action(&pages(), None, None), RuneAction::Create);
    }

    #[test]
    fn replaces_only_an_editable_page_the_user_chose() {
        assert_eq!(
            rune_action(&pages(), Some(2), Some(3)),
            RuneAction::Replace(3)
        );
        assert_eq!(
            rune_action(&pages(), Some(2), Some(2)),
            RuneAction::Refuse("backend.reason.pageGone".into())
        );
    }

    #[test]
    fn checks_the_runes_kept_even_when_some_are_missing() {
        let page = |perks: &[i64]| RunePage {
            primary_style_id: 8400,
            sub_style_id: 8200,
            selected_perk_ids: perks.to_vec(),
        };
        let full = page(&[1, 2, 3, 4, 5, 6, 7, 8, 9]);
        assert!(!is_incomplete(&full));
        assert!(same_perks(&full, &[1, 2, 3, 4, 5, 6, 7, 8, 9]));
        assert!(!same_perks(&full, &[1, 2, 3, 4, 5, 0, 7, 8, 9]));
        let partial = page(&[1, 2, 3, 4, 5, 0, 7, 8, 9]);
        assert!(is_incomplete(&partial));
        assert!(same_perks(&partial, &[1, 2, 3, 4, 5, 0, 7, 8, 9]));
        assert!(same_perks(&partial, &[1, 2, 3, 4, 5, 7, 8, 9]));
        assert!(!same_perks(&partial, &[1, 2, 3, 4, 0, 0, 7, 8, 9]));
    }

    #[test]
    fn page_body_has_the_client_fields() {
        let page = RunePage {
            primary_style_id: 8000,
            sub_style_id: 8400,
            selected_perk_ids: vec![8010, 9111, 9104, 8299, 8444, 8242, 5008, 5008, 5011],
        };
        let body = page_body(&page, Some(7));
        assert_eq!(body["name"], "Grimoire");
        assert_eq!(body["id"], 7);
        assert_eq!(body["current"], true);
        assert_eq!(body["selectedPerkIds"].as_array().unwrap().len(), 9);
        assert!(page_body(&page, None).get("id").is_none());
    }

    fn set(key: i64, title: &str) -> ItemSet {
        ItemSet {
            champion_key: key,
            title: title.into(),
            blocks: vec![Block {
                kind: "Core".into(),
                items: vec!["3078".into()],
            }],
        }
    }

    #[test]
    fn merges_item_sets_without_touching_the_users() {
        let collection = json!({
            "accountId": 1,
            "timestamp": 5,
            "itemSets": [
                { "title": "Mon set", "associatedChampions": [83], "extra": { "kept": true } },
                { "title": "Grimoire – Ancien", "associatedChampions": [83] },
                { "title": "Grimoire – Autre champion", "associatedChampions": [122] },
                { "title": "Grimoire sans tiret", "associatedChampions": [83] }
            ]
        });
        let (merged, others) = merge_item_sets(&collection, &set(83, "Grimoire – Tank")).unwrap();
        let titles: Vec<&str> = merged["itemSets"]
            .as_array()
            .unwrap()
            .iter()
            .map(|s| s["title"].as_str().unwrap())
            .collect();
        assert_eq!(
            titles,
            [
                "Mon set",
                "Grimoire – Autre champion",
                "Grimoire sans tiret",
                "Grimoire – Tank"
            ]
        );
        assert_eq!(others, 3);
        assert_eq!(merged["accountId"], 1);
        assert_eq!(merged["itemSets"][0]["extra"]["kept"], true);
        let ours = &merged["itemSets"][3];
        assert_eq!(ours["associatedMaps"], json!([11]));
        assert_eq!(
            ours["blocks"][0]["items"][0],
            json!({ "id": "3078", "count": 1 })
        );
    }

    #[test]
    fn refuses_odd_collections_and_titles() {
        assert_eq!(
            merge_item_sets(&json!({}), &set(83, "Grimoire – X")),
            Err("backend.reason.unexpectedItemSets".into())
        );
        assert_eq!(
            merge_item_sets(&json!({ "itemSets": [] }), &set(83, "Mon set")),
            Err("backend.reason.badSetTitle".into())
        );
    }

    #[test]
    fn compares_the_other_sets_by_title() {
        let before = json!({ "itemSets": [{ "title": "B" }, { "title": "A" }] });
        let (merged, _) = merge_item_sets(&before, &set(83, "Grimoire – Tank")).unwrap();
        let ours = set(83, "Grimoire – Tank");
        assert_eq!(other_titles(&merged, &ours), other_titles(&before, &ours));
        let renamed = json!({ "itemSets": [{ "title": "B" }, { "title": "C" }] });
        assert_ne!(other_titles(&renamed, &ours), other_titles(&before, &ours));
    }
}
