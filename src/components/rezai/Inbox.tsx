"use client";

import { useEffect, useState } from "react";
import { rez, type RezEnquiry } from "@/lib/rezai";

/** A phone number or email address among the answers, so the owner can reply in one tap. */
function contacts(fields: [string, string][]) {
  const values = fields.map(([, value]) => value.trim());
  const email = values.find((v) => /^[^\s@<>"?&]+@[^\s@<>"?&]+\.[a-z]{2,}$/i.test(v));
  const phone = values.find((v) => /^\+?[\d\s()-]{10,18}$/.test(v))?.replace(/[^\d+]/g, "");
  // wa.me wants the country code and no plus sign.
  const chat = phone?.replace(/^\+/, "").replace(/^0(?=\d{10}$)/, "234");
  return { email, phone, chat };
}

/** What visitors sent through the forms on the live website. */
export function Inbox({ project, onClose }: { project: string; onClose: () => void }) {
  const [list, setList] = useState<RezEnquiry[] | null>(null);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    let on = true;
    rez<RezEnquiry[]>(`/${project}/inbox`).then(
      (got) => on && setList(got),
      (e: Error) => on && setProblem(e.message),
    );
    return () => {
      on = false;
    };
  }, [project]);

  return (
    <div className="veil" role="dialog" aria-modal="true" aria-label="Messages from your website">
      <div className="dialog inbox">
        <h2>Messages</h2>
        {problem && <p className="problem">{problem}</p>}
        {!problem && !list && <p>Loading…</p>}
        {list?.length === 0 && (
          <p>Nothing yet. When someone fills a form on your live website, it shows here and is emailed to you. If your website has no form, ask for one, then publish again.</p>
        )}
        {!!list?.length && (
          <ul>
            {list.map((item) => {
              const reply = contacts(item.fields);
              return (
                <li key={item.id} className={item.is_new ? "new" : ""}>
                  <header>
                    <b>{item.form}</b>
                    <small>{new Date(item.created_at).toLocaleString("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</small>
                  </header>
                  <dl>
                    {item.fields.map(([label, value], i) => (
                      <div key={i}>
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>
                  <footer>
                    {reply.phone && <a href={`tel:${reply.phone}`}>Call</a>}
                    {reply.chat && (
                      <a href={`https://wa.me/${reply.chat}`} target="_blank" rel="noreferrer">
                        WhatsApp
                      </a>
                    )}
                    {reply.email && <a href={`mailto:${reply.email}`}>Email</a>}
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm("Delete this message?")) return;
                        try {
                          await rez(`/${project}/inbox/${item.id}`, "DELETE");
                          setList((all) => all?.filter((x) => x.id !== item.id) ?? null);
                        } catch (e) {
                          setProblem((e as Error).message);
                        }
                      }}
                    >
                      Delete
                    </button>
                  </footer>
                </li>
              );
            })}
          </ul>
        )}
        <div className="actions">
          <button type="button" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
