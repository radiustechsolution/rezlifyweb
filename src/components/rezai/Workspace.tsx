"use client";

import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import type { SessionUser } from "@/lib/session";
import { returnHref } from "@/lib/ai-host";
import { creditsLeft, creditsNow, pageName, shortTitle, type RezList, type RezProject } from "@/lib/rezai";
import { AskPanel, Code, Toolbar, type Note, type Tool } from "./Canvas";
import { Composer } from "./Composer";
import { EditPanel, usePicked, type Edit } from "./Edit";
import { Emblem } from "./Emblem";
import { Resize, useWidth } from "./Resize";
import { Icon } from "./Icon";
import { Inbox } from "./Inbox";
import { Tray, usePictures } from "./pictures";
import { Answered, splitAnswers } from "./Questions";
import { Reply } from "./Reply";
import { SideMenu } from "./SideMenu";
import { LiveSteps, NotifyCard, useReadyNotice, Worked } from "./Steps";
import { Tools } from "./Tools";
import { planBody, usePlanFirst } from "./plan";
import { useAway } from "./useAway";

/** The pictures used on the website, shown in the chat as they arrive. */
function Photos({ urls }: { urls?: string[] }) {
  if (!urls?.length) return null;
  return (
    <div className="shots">
      {urls.map((url) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={url} src={url} alt="A picture on your website" loading="lazy" />
      ))}
    </div>
  );
}

/** One website being made: a top bar, the chat beside what it looks like, and the side menu. */
export function Workspace(props: {
  project: RezProject;
  user: SessionUser | null;
  list: RezList | null;
  busy: boolean;
  note: React.ReactNode;
  onChange: (request: string, pictures: object) => Promise<boolean>;
  onUndo: () => void;
  onStop: () => Promise<boolean>;
  onEdit: (edit: Edit) => Promise<boolean>;
  onBuildPlan: () => Promise<boolean>;
  onPublish: (name?: string) => Promise<boolean>;
  onNew: () => void;
  onOpen: (p: RezProject) => void;
  onDelete: (p: RezProject) => void;
  onMore: () => void;
}) {
  const { project } = props;
  const working = project.status === "working";
  const planning = working && project.step === "plan";
  const planMode = usePlanFirst();
  const domain = props.list?.domain ?? "sites.rezlify.com";
  const verified = props.user?.emailVerified !== false;

  const [text, setText] = useState("");
  const pictures = usePictures();
  const [menu, setMenu] = useState(false);
  const [pop, setPop] = useState<"name" | "versions" | "pages" | null>(null);
  // The page being looked at in the preview.
  const [page, setPage] = useState("index.html");
  const [details, setDetails] = useState(false);
  // Messages from the live website. Once opened, they are no longer new.
  const [inbox, setInbox] = useState(false);
  const [seen, setSeen] = useState(false);
  const [dialog, setDialog] = useState<"publish" | "share" | null>(null);
  const [name, setName] = useState("");
  const [copied, setCopied] = useState(false);
  // On a phone only one of the two is on screen.
  const [view, setView] = useState<"chat" | "see">("chat");
  const [chatWidth, setChatWidth] = useWidth("rz_chat_width", 380);
  const [sideWidth, setSideWidth] = useWidth("rz_side_width", 320);
  // On a computer the chat can be put away.
  const [wide, setWide] = useState(false);
  const [small, setSmall] = useState(false);
  const [reloads, setReloads] = useState(0);
  const log = useRef<HTMLDivElement>(null);
  // The tool in hand. "text" changes words by hand; the others point at what the AI should change.
  const [wanted, setTool] = useState<Tool | null>(null);
  const tool = !working && project.version > 0 ? wanted : null;
  const editing = tool === "text";
  const [notes, setNotes] = useState<Note[]>([]);
  const [sketchBox, setSketchBox] = useState<HTMLDivElement | null>(null);
  // What fills the big side: the website, its pages or its files.
  const [screen, setScreen] = useState<"preview" | "pages" | "code">("preview");
  const frame = useRef<HTMLIFrameElement>(null);
  const picks = usePicked(frame, editing);
  const nameBox = useAway<HTMLDivElement>(pop === "name", () => setPop(null));
  const versionBox = useAway<HTMLDivElement>(pop === "versions", () => setPop(null));
  const pagesBox = useAway<HTMLDivElement>(pop === "pages", () => setPop(null));

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [project.messages.length, project.pages.length, project.step, view, wide]);

  useReadyNotice(project);

  // A change typed while building waits, and is sent when the build finishes.
  const [queued, setQueued] = useState<{ text: string; body: object } | null>(null);
  useEffect(() => {
    if (!queued || working) return;
    const next = queued;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQueued(null);
    if (project.status !== "ready") {
      setText(next.text);
      return;
    }
    void props.onChange(next.text, next.body).then((sent) => {
      if (sent) pictures.clear();
      else setText(next.text);
    });
    // Only the end of a build sends it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [working]);

  const site = project.site;
  const fresh = seen ? 0 : (site?.new_messages ?? 0);
  const openInbox = () => {
    setPop(null);
    setSeen(true);
    setInbox(true);
  };
  const title = shortTitle(project.title);
  const preview = project.preview_url;
  const pages = project.site_pages ?? [];
  const shown = pages.includes(page) ? page : "index.html";
  const address = preview ? `${preview.replace(/index\.html$/, shown)}?v=${project.version}` : "";
  // While editing, a saved change is shown in place, so the address must not move with the version.
  const source = tool && preview ? `${preview.replace(/index\.html$/, shown)}?edit=1&tool=${tool}&r=${reloads}` : address;
  const tell = (message: object) => frame.current?.contentWindow?.postMessage(message, "*");
  const take = (next: Tool | null) => {
    picks.reset();
    setTool(next);
    setReloads((n) => n + 1);
    if (next) {
      setScreen("preview");
      setView("see");
    }
  };
  const open = (file: string) => {
    picks.reset();
    setPage(file);
    setScreen("preview");
    setReloads((n) => n + 1);
    setView("see");
  };
  // A request made with a tool goes to the chat like one typed there.
  const ask = async (request: string) => {
    const sent = await props.onChange(request, planBody());
    if (sent) {
      take(null);
      setView("chat");
    }
    return sent;
  };
  const lastReply = project.messages.map((m) => m.from).lastIndexOf("ai");
  const label = [...project.messages].reverse().find((m) => m.version === project.version)?.label;
  const publishLabel = !site ? "Publish" : project.unpublished_changes || site.status === "taken_down" ? "Update live site" : "Published";

  return (
    <section className={`ws ${preview ? "" : "first"} ${view === "see" && preview ? "see" : ""} ${wide && preview ? "wide" : ""}`} style={{ "--chat": `${chatWidth}px`, "--side": `${sideWidth}px` } as CSSProperties}>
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
                {site && (
                  <button onClick={openInbox}>
                    <Icon name="chat" />
                    Messages from your website
                  </button>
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
            <div className="ws-spot" ref={versionBox}>
              <button className="ws-icon ws-desk" aria-label="Versions" title="Versions" aria-expanded={pop === "versions"} onClick={() => setPop(pop === "versions" ? null : "versions")}>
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
                        take(null);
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
            <button className="ws-icon ws-desk" aria-label={wide ? "Show the chat" : "Hide the chat"} aria-pressed={wide} title={wide ? "Show the chat" : "Hide the chat"} onClick={() => setWide(!wide)}>
              <Icon name="panel" />
            </button>
            <div className="seg ws-desk" role="tablist" aria-label="What to look at">
              {(
                [
                  ["preview", "globe", "Preview"],
                  ["pages", "file", "Pages"],
                  ["code", "code", "Code"],
                ] as const
              ).map(([id, icon, label]) => (
                <button
                  key={id}
                  role="tab"
                  type="button"
                  aria-selected={screen === id}
                  aria-label={label}
                  title={label}
                  onClick={() => {
                    if (id !== "preview") take(null);
                    setScreen(id);
                  }}
                >
                  <Icon name={icon} />
                  {screen === id && <span>{label}</span>}
                </button>
              ))}
            </div>
            <span className="ws-gap ws-desk" />
            <button className="ws-icon ws-desk" aria-label={small ? "Show computer size" : "Show phone size"} aria-pressed={small} title={small ? "Computer size" : "Phone size"} onClick={() => setSmall(!small)}>
              <Icon name={small ? "phone" : "computer"} />
            </button>
            <div className="ws-spot addr" ref={pagesBox}>
              <button type="button" aria-label="Reload the preview" title="Reload" onClick={() => { picks.reset(); setReloads(reloads + 1); }}>
                <Icon name="reload" />
              </button>
              <button type="button" className="ws-page" aria-label="Choose a page" aria-expanded={pop === "pages"} onClick={() => setPop(pop === "pages" ? null : "pages")}>
                <span>{shown === "index.html" ? "Homepage" : pageName(shown)}</span>
                <Icon name="down" />
              </button>
              {pop === "pages" && (
                <div className="ws-pop left">
                  {pages.map((file) => (
                    <button
                      key={file}
                      aria-current={file === shown ? "page" : undefined}
                      onClick={() => {
                        setPop(null);
                        open(file);
                      }}
                    >
                      {pageName(file)}
                      {file === shown && <Icon name="done" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <a className="ws-icon ws-desk" aria-label="Open the preview in a new tab" title="Open in a new tab" href={address} target="_blank" rel="noreferrer">
              <Icon name="open" />
            </a>
          </div>
        )}

        <div className="ws-group ws-end">
          {project.can_undo && (
            <button className="ws-icon ws-touch" aria-label="Undo the last change" title="Undo the last change" disabled={working || props.busy} onClick={() => { if (window.confirm("Undo the last change?")) { take(null); props.onUndo(); } }}>
              <Icon name="history" />
            </button>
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
          {preview && props.list?.offer && (
            <button className="ws-pill ws-up ws-desk" onClick={props.onMore}>
              <Icon name="bolt" />
              <span>Credits</span>
            </button>
          )}
          <button
            className="ws-pill ws-go"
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
                {m.from === "you" && i === 0 ? (
                  <>
                    <div className="msg me">{splitAnswers(m.text).said}</div>
                    {splitAnswers(m.text).answered.map((a) => (
                      <Answered key={a.ask} {...a} />
                    ))}
                  </>
                ) : m.from === "you" ? (
                  <div className="msg me">{m.text}</div>
                ) : m.kind === "plan" ? (
                  <div className="msg">{m.text}</div>
                ) : m.kind === "proposal" ? (
                  <div className="proposal">
                    <b>The plan</b>
                    <p>{m.text}</p>
                    {project.plan_open && i === project.messages.map((x) => x.kind).lastIndexOf("proposal") && (
                      <div>
                        <button type="button" className="ws-pill dark" disabled={props.busy} onClick={() => void props.onBuildPlan()}>
                          Build this
                        </button>
                        <small>{planMode ? "Or type what to change." : "Or type, and it is built with your note."}</small>
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    {i === lastReply && !working && <Photos urls={project.photos} />}
                  <Reply
                    message={m}
                    busy={working || props.busy}
                    onUndo={
                      i === lastReply && m.version === project.version && project.can_undo
                        ? () => {
                            take(null);
                            props.onUndo();
                          }
                        : undefined
                    }
                  />
                  </>
                )}
              </Fragment>
            ))}
            {project.status === "failed" && project.error && project.messages.at(-1)?.text !== project.error && <div className="msg">{project.error}</div>}
            {working && <LiveSteps project={project} />}
            {working && <Photos urls={project.photos} />}
            {queued && (
              <div className="queued">
                <div className="msg me">{queued.text}</div>
                <small>
                  I will do this when the build finishes. Keep this page open.{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setText(queued.text);
                      setQueued(null);
                    }}
                  >
                    Cancel
                  </button>
                </small>
              </div>
            )}
            {!working && preview && (
              <div className="ws-card">
                <span>
                  <b>{label || `Version ${project.version}`}</b>
                  <small>{label ? `Version ${project.version}` : title}</small>
                </span>
                {pages.length > 0 && (
                  <button className="ws-pill" aria-expanded={details} onClick={() => setDetails(!details)}>
                    Details
                  </button>
                )}
                <button className="ws-pill" onClick={() => take("text")}>
                  Edit
                </button>
                <button className="ws-pill ws-touch" onClick={() => setView("see")}>
                  See it
                </button>
                {details && (
                  <ul>
                    {pages.map((file) => (
                      <li key={file}>
                        <button
                          type="button"
                          onClick={() => open(file)}
                        >
                          {pageName(file)}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
          <div className="ws-dock">
            {props.note}
            {!working && project.version > 0 && props.list && (
              <div className="ws-left">
                <span>
                  {props.list.offer || props.list.plan ? (
                    <button type="button" className="ws-credits" onClick={props.onMore}>
                      {creditsLeft(props.list)}
                    </button>
                  ) : (
                    creditsLeft(props.list)
                  )}
                </span>
                {site && (
                  <button type="button" className="ws-pill ws-inbox" onClick={openInbox}>
                    Messages{fresh > 0 && <b aria-label={`${fresh} new`}>{fresh}</b>}
                  </button>
                )}
                {publishLabel !== "Published" && (
                  <button type="button" className="ws-pill ws-go" disabled={props.busy} onClick={() => (site ? void props.onPublish() : setDialog("publish"))}>
                    {publishLabel}
                  </button>
                )}
              </div>
            )}
            {!working && props.list && creditsNow(props.list) < ((project.version > 0 ? props.list.costs?.change : props.list.costs?.new) ?? 1) && (
              <div className="notify out" role="status">
                <b>{creditsNow(props.list) ? "Not enough credits" : "You are out of credits"}</b>
                <span>
                  Your work is saved.
                  {props.list.free_returns ? ` Free credits come back ${props.list.free_returns}.` : ""}
                  {project.version > 0 ? " Changing words and photos by hand is still free." : ""}
                </span>
                {props.list.offer && (
                  <div>
                    <button type="button" className="ws-pill ws-go" onClick={props.onMore}>
                      Add credits
                    </button>
                  </div>
                )}
              </div>
            )}
            {working && !planning && <NotifyCard />}
            <Composer
              value={text}
              onValue={setText}
              disabled={props.busy || pictures.uploading || !!queued}
              onStop={
                working
                  ? () => {
                      if (planning || window.confirm("Stop this build? If it has already started, its credits are used.")) void props.onStop();
                    }
                  : undefined
              }
              placeholder={working ? "Send a follow-up" : project.plan_open && planMode ? "Say what to change in the plan" : pictures.pictures.length ? "Say what to do with them" : project.version ? "Ask for a change" : "Describe your website"}
              tray={<Tray pictures={pictures} />}
              tools={<Tools guest={false} text={text} pictures={pictures} onText={setText} onSignIn={() => {}} />}
              onSubmit={async () => {
                if (working) {
                  setQueued({ text: text.trim(), body: { ...planBody(), ...pictures.body() } });
                  setText("");
                  return;
                }
                if (await props.onChange(text.trim(), { ...planBody(), ...pictures.body() })) {
                  setText("");
                  pictures.clear();
                }
              }}
            />
          </div>
        </div>

        <Resize label="Chat width" panel="before" min={300} usual={380} max={() => Math.min(640, window.innerWidth - 420)} onWidth={setChatWidth} />
        <div className="ws-view">
          {view === "see" && props.note}
          {screen === "code" && preview && <Code project={project.id} version={project.version} />}
          {screen === "pages" && preview && (
            <div className="sheet-view">
              <ul>
                {pages.map((file) => (
                  <li key={file}>
                    <span>
                      <b>{pageName(file)}</b>
                      <small>{file}</small>
                    </span>
                    <button type="button" className="ws-pill" onClick={() => open(file)}>
                      Open
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className={screen === "preview" || !preview ? "ws-stage" : "ws-stage off"}>
          <div className={screen === "preview" || !preview ? "frame" : "frame off"}>
            <div className={small ? "win small" : "win"}>
              {preview ? (
                <iframe ref={frame} key={tool ? `${tool}-${shown}-${reloads}` : `${project.version}-${reloads}`} title="Your website" src={source} sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox" />
              ) : (
                <div className="waiting">
                  <Emblem size={76} />
                  <span>{planning ? "Writing the plan" : working ? "Building your website" : project.plan_open ? "Your website is built once you approve the plan." : "Nothing built yet. Send your request again."}</span>
                </div>
              )}
              <div className="sketch-box" ref={setSketchBox} />
            </div>
            {preview && !working && <Toolbar tool={tool} notes={notes.length} onTool={take} />}
          </div>
          {((tool && tool !== "text") || editing) && (
            <>
              <Resize label="Side panel width" panel="after" min={260} usual={320} max={() => Math.max(260, Math.min(460, window.innerWidth - chatWidth - 440))} onWidth={setSideWidth} />
              <div className="ws-aside">
                {tool && tool !== "text" && (
                  <AskPanel
                    key={`${tool}-${shown}`}
                    tool={tool}
                    page={shown}
                    frame={frame}
                    sketch={(canvas) => sketchBox && createPortal(canvas, sketchBox)}
                    busy={props.busy}
                    notes={notes}
                    onNotes={setNotes}
                    onSend={ask}
                    onDone={() => take(null)}
                  />
                )}
                {editing && (
                  <EditPanel
                    page={shown}
                    pages={pages.length}
                    picked={picks.picked}
                    missed={picks.missed}
                    busy={props.busy}
                    onSave={async (change, value) => {
                      if (!(await props.onEdit(change))) return false;
                      tell({ rz: "set", kind: change.kind, index: change.index, value });
                      picks.reset();
                      return true;
                    }}
                    onCancel={() => {
                      tell({ rz: "clear" });
                      picks.reset();
                    }}
                    onDone={() => take(null)}
                  />
                )}
              </div>
            </>
          )}
          </div>
        </div>
      </div>

      {menu && props.user && <SideMenu user={props.user} list={props.list} current={project.id} onClose={() => setMenu(false)} onNew={props.onNew} onOpen={props.onOpen} onDelete={props.onDelete} />}

      {inbox && <Inbox project={project.id} onClose={() => setInbox(false)} />}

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
