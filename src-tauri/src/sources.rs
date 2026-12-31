//! The "Sources" window: U.GG, OP.GG, Lolalytics and OneTricks pages for the current matchup,
//! opened side by side with the app (SPEC §8). The app only shows these pages, it never reads
//! them. The window has no capability, so the pages it shows cannot call the app's commands.

use tauri::webview::{NewWindowResponse, PermissionResponse};
use tauri::{AppHandle, Manager, Url, WebviewUrl, WebviewWindowBuilder};

use std::sync::Arc;

use crate::journal::Journal;
use crate::key_param;

const LABEL: &str = "sources";
/// Hosts the window may be opened on (the same list as `src/engine/sources.ts`).
const HOSTS: [&str; 4] = ["u.gg", "op.gg", "lolalytics.com", "www.onetricks.gg"];

/// An https address on one of the source sites, or an error message key.
pub fn source_url(address: &str) -> Result<Url, String> {
    let url = Url::parse(address)
        .map_err(|_| format!("backend.sources.badAddress|address={}", key_param(address)))?;
    let allowed = url.scheme() == "https"
        && url.port().is_none()
        && url.username().is_empty()
        && url.host_str().is_some_and(|h| HOSTS.contains(&h));
    if allowed {
        Ok(url)
    } else {
        Err(format!(
            "backend.sources.notAllowed|address={}",
            key_param(address)
        ))
    }
}

/// Whether the window may go to an address, from a link or a redirect inside a page: https on
/// a source site or one of its subdomains (`www.op.gg`, `euw.op.gg`).
/// Anything else is refused, so the window never wanders to other sites.
pub fn may_navigate(url: &Url) -> bool {
    if url.as_str() == "about:blank" {
        return true;
    }
    url.scheme() == "https"
        && url.username().is_empty()
        && url.host_str().is_some_and(|host| {
            HOSTS.iter().any(|site| {
                let site = site.trim_start_matches("www.");
                host == site || host.ends_with(&format!(".{site}"))
            })
        })
}

/// Opens the address in the sources window, creating it or reusing it.
pub fn open(app: &AppHandle, address: &str, title: &str) -> Result<(), String> {
    let url = source_url(address)?;
    // "Sources" is the same word in French and English: the title stays built here.
    let title = format!("Sources – {title}");
    if let Some(window) = app.get_webview_window(LABEL) {
        window.navigate(url).map_err(|e| e.to_string())?;
        let _ = window.set_title(&title);
        let _ = window.unminimize();
        let _ = window.set_focus();
        return Ok(());
    }
    let handle = app.clone();
    let journal = app.state::<Arc<Journal>>().inner().clone();
    WebviewWindowBuilder::new(app, LABEL, WebviewUrl::External(url))
        .title(title)
        .on_navigation(move |url| {
            let allowed = may_navigate(url);
            if !allowed {
                // The host only: the rest of an address may carry anything.
                let host = url.host_str().unwrap_or(url.scheme());
                journal.note(&format!("sources: navigation to {host} refused"));
            }
            allowed
        })
        // A link that asks for a new window opens in this one, if allowed; never a new window.
        .on_new_window(move |url, _| {
            if may_navigate(&url) {
                let handle = handle.clone();
                tauri::async_runtime::spawn(async move {
                    if let Some(window) = handle.get_webview_window(LABEL) {
                        let _ = window.navigate(url);
                    }
                });
            }
            NewWindowResponse::Deny
        })
        // These pages are only looked at: no download, no camera, position or notification.
        .on_download(|_, _| false)
        .on_permission_request(|_, _| PermissionResponse::Deny)
        .inner_size(1100.0, 860.0)
        .min_inner_size(600.0, 400.0)
        .build()
        .map(|_| ())
        .map_err(|e| {
            format!(
                "backend.sources.openFailed|error={}",
                key_param(&e.to_string())
            )
        })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn opens_only_the_source_sites() {
        assert!(source_url("https://u.gg/lol/champions/yorick/build/top?opp=darius").is_ok());
        assert!(source_url("https://www.onetricks.gg/champions/builds/Yorick").is_ok());
        for bad in [
            "http://u.gg/lol",
            "https://u.gg.evil.example/lol",
            "https://evil.example/?u.gg",
            "https://user@op.gg/",
            "https://op.gg:8443/",
            "file:///etc/passwd",
            "javascript:alert(1)",
            "https://127.0.0.1/",
        ] {
            assert!(source_url(bad).is_err(), "{bad}");
        }
        assert_eq!(
            source_url("https://evil.example/a|b").unwrap_err(),
            "backend.sources.notAllowed|address=https://evil.example/a/b"
        );
    }

    #[test]
    fn stays_on_the_source_sites() {
        let ok = |s: &str| may_navigate(&Url::parse(s).unwrap());
        for good in [
            "https://u.gg/lol/tier-list",
            "https://www.op.gg/champions/yorick",
            "https://euw.op.gg/",
            "https://lolalytics.com/lol/yorick/build/",
            "https://www.onetricks.gg/champions/builds/Yorick",
            "https://onetricks.gg/",
            "about:blank",
        ] {
            assert!(ok(good), "{good}");
        }
        for bad in [
            "http://u.gg/",
            "https://evilu.gg/",
            "https://u.gg.evil.example/",
            "https://accounts.google.com/",
            "https://user@op.gg/",
            "file:///etc/passwd",
        ] {
            assert!(!ok(bad), "{bad}");
        }
    }
}
