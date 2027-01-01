"use client";

import { useEffect, useRef, useState } from "react";
import { rezPicture, RezError } from "@/lib/rezai";
import { Icon } from "./Icon";

/** Their own photo goes on the website; a "look" is a screenshot whose design is followed. */
export type Role = "photo" | "look";

export type Picture = { key: number; role: Role; url: string; id: string | null };

const MOST: Record<Role, number> = { photo: 8, look: 2 };
const LONGEST = 1600;

/** Made smaller before it is sent, so that it goes quickly on mobile data. */
export async function shrink(file: File, role: Role): Promise<File> {
  const image = await createImageBitmap(file, { imageOrientation: "from-image" });
  // A logo keeps its see-through background.
  const type = role === "photo" && file.type === "image/png" ? "image/png" : "image/jpeg";
  let longest = LONGEST;
  for (;;) {
    const scale = Math.min(1, longest / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const draw = canvas.getContext("2d")!;
    if (type === "image/jpeg") {
      draw.fillStyle = "#fff";
      draw.fillRect(0, 0, canvas.width, canvas.height);
    }
    draw.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, type, 0.85));
    if (!blob) throw new Error("no picture");
    if (blob.size <= 900_000 || longest <= 600) return new File([blob], type === "image/png" ? "picture.png" : "picture.jpg", { type });
    longest = Math.round(longest * 0.75);
  }
}

/** The pictures waiting to go with the next message. */
export function usePictures() {
  const [pictures, setPictures] = useState<Picture[]>([]);
  const [problem, setProblem] = useState("");
  const next = useRef(0);
  const urls = useRef(new Set<string>());

  useEffect(() => {
    const made = urls.current;
    return () => made.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const drop = (key: number) => setPictures((now) => now.filter((p) => p.key !== key));

  const add = (role: Role, files: File[]) => {
    const room = MOST[role] - pictures.filter((p) => p.role === role).length;
    setProblem(files.length > room ? (role === "photo" ? "You can add up to 8 photos at a time." : "You can add up to 2 screenshots to copy a look.") : "");
    files.slice(0, Math.max(0, room)).forEach(async (file) => {
      const key = ++next.current;
      const url = URL.createObjectURL(file);
      urls.current.add(url);
      setPictures((now) => [...now, { key, role, url, id: null }]);
      try {
        const id = await rezPicture(await shrink(file, role));
        setPictures((now) => now.map((p) => (p.key === key ? { ...p, id } : p)));
      } catch (e) {
        drop(key);
        setProblem(e instanceof RezError ? e.message : "We could not read that picture. Use a JPG, PNG or WebP.");
      }
    });
  };

  const ids = (role: Role) => pictures.filter((p) => p.role === role && p.id).map((p) => p.id as string);

  return {
    pictures,
    problem,
    add,
    remove: (key: number) => {
      setProblem("");
      drop(key);
    },
    clear: () => {
      setProblem("");
      setPictures([]);
    },
    uploading: pictures.some((p) => !p.id),
    hasLook: pictures.some((p) => p.role === "look"),
    /** What to send with a request. */
    body: () => (pictures.length ? { photos: ids("photo"), look: ids("look") } : {}),
  };
}

export type Pictures = ReturnType<typeof usePictures>;

/** Small copies of what has been added, each with a way to take it out. */
export function Tray({ pictures }: { pictures: Pictures }) {
  if (!pictures.pictures.length && !pictures.problem) return null;
  return (
    <div className="tray">
      {pictures.pictures.map((p) => (
        <span key={p.key} className={p.id ? "thumb" : "thumb up"}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.url} alt={p.role === "look" ? "A look to copy" : "Your photo"} />
          {p.role === "look" && <small>Look</small>}
          <button type="button" aria-label="Remove picture" onClick={() => pictures.remove(p.key)}>
            &#215;
          </button>
        </span>
      ))}
      {pictures.problem && (
        <span className="trayproblem" role="alert">
          {pictures.problem}
        </span>
      )}
    </div>
  );
}

/** The two picture choices, and the file pickers behind them. The pickers stay when the menu closes. */
export function usePicker(pictures: Pictures, onPicked: () => void) {
  const photos = useRef<HTMLInputElement>(null);
  const look = useRef<HTMLInputElement>(null);

  const input = (role: Role, ref: React.RefObject<HTMLInputElement | null>) => (
    <input
      ref={ref}
      type="file"
      hidden
      multiple
      accept="image/jpeg,image/png,image/webp"
      aria-label={role === "photo" ? "Choose your photos" : "Choose a screenshot"}
      onChange={(e) => {
        const files = Array.from(e.target.files ?? []);
        e.target.value = "";
        if (!files.length) return;
        pictures.add(role, files);
        onPicked();
      }}
    />
  );

  return {
    inputs: (
      <>
        {input("photo", photos)}
        {input("look", look)}
      </>
    ),
    choices: (
      <>
        <button type="button" className="pick" onClick={() => photos.current?.click()}>
          <Icon name="photo" />
          <b>Use my photos</b>
          <span>Your pictures and logo go on the website</span>
        </button>
        <button type="button" className="pick" onClick={() => look.current?.click()}>
          <Icon name="look" />
          <b>Copy a look</b>
          <span>Add a screenshot of a design you like</span>
        </button>
      </>
    ),
  };
}
