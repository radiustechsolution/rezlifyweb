"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import type { SessionUser } from "@/lib/session";
import { returnHref } from "@/lib/ai-host";
import { shortTitle, type RezList, type RezProject } from "@/lib/rezai";
import { AddButton } from "./AddButton";
import { Composer } from "./Composer";
import { Emblem } from "./Emblem";
import { Icon } from "./Icon";
import { Tray, usePictures } from "./pictures";
import { SideMenu } from "./SideMenu";
import { LiveSteps, useReadyNotice, Worked } from "./Steps";
import { useAway } from "./useAway";

/** One website being made: a top bar, the chat beside what it looks like, and the side menu. */
export function Workspace(props: {
  project: RezProject;
  user: SessionUser | null;
  list: RezList | null;
  busy: boolean;
  note: React.ReactNode;
  onChange: (request: string, pictures: object) => Promise<boolean>;
  onUndo: () => void;
  onPublish: (name?: string) => Promise<boolean>;
  onNew: () => void;
  onOpen: (p: RezProject) => void;
  onDelete: (p: RezProject) => void;
}) {
  const { project } = props;
  const working = project.status === "working";
  const domain = props.list?.domain ?? "sites.rezlify.com";
  const verified = props.user?.emailVerified !== false;

  const [text, setText] = useState("");
  const pictures = usePictures();
  const [menu, setMenu] = useState(false);
  const [pop, setPop] = useState<"name" | "versions" | null>(null);
  const [dialog, setDialog] = useState<"publish" | "share" | null>(null);
  const [name, setName] = useState("");
  const [copied, setCopied] = useState(false);
  // On a phone only one of the two is on screen.
  const [view, setView] = useState<"chat" | "see">("chat");
  // On a computer the chat can be put away.
  const [wide, setWide] = useState(false);
  const [small, setSmall] = useState(false);
  const [reloads, setReloads] = useState(0);
  const log = useRef<HTMLDivElement>(null);
  const nameBox = useAway<HTMLDivElement>(pop === "name", () => setPop(null));
  const versionBox = useAway<HTMLDivElement>(pop === "versions", () => setPop(null));

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [project.messages.length, project.pages.length, project.step, view, wide]);

  useReadyNotice(project);

  const site = project.site;
  const title = shortTitle(project.title);
  const preview = project.preview_url;
  const address = preview ? `${preview}?v=${project.version}` : "";
  const publishLabel = !site ? "Publish" : project.unpublished_changes || site.status === "taken_down" ? "Update live site" : "Published";

  return (
    <section className={`ws ${preview ? "" : "first"} ${view === "see" && preview ? "see" : ""} ${wide && preview ? "wide" : ""}`}>
      <div className="ws-bar">
        <div className="ws-group ws-start">
          <button className="ws-icon" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu(true)}>
            <Icon name="menu" />
          </button>
          <div className="ws-spot ws-namespot" ref={nameBox}>
            <button className="ws-name" aria-expanded={pop === "name"} onClick={() => setPop(pop === "name" ? null : "name")}>
              <span>{title}</span>
              <Icon name="down" />
            </button>
            {pop === "name" && (
              <div className="ws-pop left">
                {site && site.status === "live" && (
                  <a href={site.url} target="_blank" rel="noreferrer">
                    <Icon name="open" />
                    {site.url.replace("https://", "")}
                  </a>
                )}
                <button
                  onClick={() => {
                    setPop(null);
                    props.onNew();
                  }}
                >
                  <Icon name="new" />
                  New website
                </button>
                <button
                  onClick={() => {
                    setPop(null);
                    props.onDelete(project);
                  }}
                >
                  <Icon name="bin" />
                  Delete this website
                </button>
              </div>
            )}
          </div>
        </div>

        {preview && (
          <div className="ws-group ws-mid">
            <button className="ws-icon ws-desk" aria-label={wide ? "Show the chat" : "Hide the chat"} aria-pressed={wide} title={wide ? "Show the chat" : "Hide the chat"} onClick={() => setWide(!wide)}>
              <Icon name="panel" />
            </button>
            <button className="ws-icon ws-desk" aria-label={small ? "Show computer size" : "Show phone size"} aria-pressed={small} title={small ? "Computer size" : "Phone size"} onClick={() => setSmall(!small)}>
              <Icon name={small ? "computer" : "phone"} />
            </button>
            <button className="ws-icon ws-shown" aria-label="Reload the preview" title="Reload" onClick={() => setReloads(reloads + 1)}>
              <Icon name="reload" />
            </button>
            <a className="ws-icon ws-shown" aria-label="Open the preview in a new tab" title="Open in a new tab" href={address} target="_blank" rel="noreferrer">
              <Icon name="open" />
            </a>
          </div>
        )}

        <div className="ws-group ws-end">
          {project.version > 0 && (
            <div className="ws-spot" ref={versionBox}>
              <button className="ws-icon" aria-label="Versions" title="Versions" aria-expanded={pop === "versions"} onClick={() => setPop(pop === "versions" ? null : "versions")}>
                <Icon name="history" />
              </button>
              {pop === "versions" && (
                <div className="ws-pop">
                  <p>You are on version {project.version}.</p>
                  {project.can_undo ? (
                    <button
                      disabled={working || props.busy}
                      onClick={() => {
                        setPop(null);
                        props.onUndo();
                      }}
                    >
                      <Icon name="history" />
                      Undo the last change
                    </button>
                  ) : (
                    <p>There is no earlier version to go back to.</p>
                  )}
                </div>
              )}
            </div>
          )}
          {preview && (
            <button className="ws-icon ws-touch" aria-label={view === "see" ? "Back to the chat" : "See the website"} onClick={() => setView(view === "see" ? "chat" : "see")}>
              <Icon name={view === "see" ? "chat" : "eye"} />
            </button>
          )}
          {preview && (
            <button className="ws-pill ws-desk" onClick={() => setDialog("share")}>
              Share
            </button>
          )}
          <button
            className="ws-pill dark"
            disabled={working || props.busy || project.version < 1 || publishLabel === "Published"}
            onClick={() => (site ? void props.onPublish() : setDialog("publish"))}
          >
            {publishLabel}
          </button>
        </div>
      </div>

      <div className="ws-body">
        <div className="ws-chat">
          <div className="ws-log" ref={log} aria-live="polite">
            {project.messages.map((m, i) => (
              <Fragment key={i}>
                {/* What was done sits just above the words that say it is done. */}
                {project.status === "ready" && i === project.messages.length - 1 && m.from === "ai" && <Worked project={project} />}
                <div className={m.from === "you" ? "msg me" : "msg"}>{m.text}</div>
              </Fragment>
            ))}
            {project.status === "failed" && project.error && project.messages.at(-1)?.text !== project.error && <div className="msg">{project.error}</div>}
            {working && <LiveSteps project={project} />}
            {!working && preview && (
              <div className="ws-card">
                <span>
                  <b>Version {project.version}</b>
                  <small>{title}</small>
                </span>
                <button className="ws-pill ws-touch" onClick={() => setView("see")}>
                  See it
                </button>
                <button className="ws-pill ws-desk" onClick={() => setDialog("share")}>
                  Share
                </button>
              </div>
            )}
          </div>
          <div className="ws-dock">
            {props.note}
            <Composer
              value={text}
              onValue={setText}
              disabled={working || props.busy || pictures.uploading}
              placeholder={working ? "One moment, still building" : pictures.pictures.length ? "Say what to do with them" : project.version ? "Ask for a change" : "Describe your website"}
              tray={<Tray pictures={pictures} />}
              add={<AddButton pictures={pictures} disabled={working || props.busy} />}
              onSubmit={async () => {
                if (await props.onChange(text.trim(), pictures.body())) {
                  setText("");
                  pictures.clear();
                }
              }}
            />
          </div>
        </div>

        <div className="ws-view">
          {view === "see" && props.note}
          <div className="frame">
            <div className={small ? "win small" : "win"}>
              {preview ? (
                <iframe key={`${project.version}-${reloads}`} title="Your website" src={address} sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox" />
              ) : (
                <div className="waiting">
                  <Emblem size={76} />
                  <span>{working ? "Building your website" : "Nothing built yet. Send your request again."}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {menu && props.user && <SideMenu user={props.user} list={props.list} current={project.id} onClose={() => setMenu(false)} onNew={props.onNew} onOpen={props.onOpen} onDelete={props.onDelete} />}

      {dialog === "share" && preview && (
        <div className="veil" role="dialog" aria-modal="true" aria-label="Share the preview">
          <div className="dialog">
            <h2>Share the preview</h2>
            <p>Send this link so someone can look before you publish. Anyone who has it can see the website as it is now.</p>
            <div className="address">
              <input readOnly aria-label="Preview link" value={preview} onFocus={(e) => e.target.select()} />
            </div>
            <div className="actions">
              <button
                type="button"
                onClick={() => {
                  setDialog(null);
                  setCopied(false);
                }}
              >
                Close
              </button>
              <button
                type="button"
                className="primary"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(preview);
                    setCopied(true);
                  } catch {
                    // The link is in the box to copy by hand.
                  }
                }}
              >
                {copied ? "Copied" : "Copy link"}
              </button>
            </div>
          </div>
        </div>
      )}

      {dialog === "publish" && (
        <div className="veil" role="dialog" aria-modal="true" aria-label="Publish your website">
          <form
            className="dialog"
            onSubmit={async (e) => {
              e.preventDefault();
              if (await props.onPublish(name.trim())) setDialog(null);
            }}
          >
            <h2>Publish your website</h2>
            <label htmlFor="rzai-name">Choose its address</label>
            <div className="address">
              <input id="rzai-name" autoFocus required minLength={3} maxLength={30} value={name} onChange={(e) => setName(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} />
              <span>.{domain}</span>
            </div>
            <p>Anyone with the link can see it. Check that the gaps in [brackets] are filled first.</p>
            {!verified && <a href={returnHref("/verify-email")}>Confirm your email before publishing</a>}
            {props.note}
            <div className="actions">
              <button type="button" onClick={() => setDialog(null)}>
                Cancel
              </button>
              <button className="primary" disabled={props.busy || name.length < 3}>
                Publish
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
