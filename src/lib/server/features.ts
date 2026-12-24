import { laravel } from "./laravel";

/** Parts of the app that can be switched on or off without a deploy (set on the API side). */
export type Features = { verification: boolean; photoFill: boolean; aiWriting: boolean; photoSearch: boolean; feed: boolean; loadingScreen: boolean; siteFill?: boolean };

/** If the API can't be asked, everything optional counts as off. */
export async function getFeatures(): Promise<Features> {
  try {
    const res = await laravel("/features");
    if (!res.ok) return { verification: false, photoFill: false, aiWriting: false, photoSearch: false, feed: false, loadingScreen: false };
    const body = (await res.json()) as Partial<Features>;
    return {
      verification: body.verification === true,
      photoFill: body.photoFill === true,
      siteFill: body.siteFill === true,
      aiWriting: body.aiWriting === true,
      photoSearch: body.photoSearch === true,
      feed: body.feed === true,
      loadingScreen: body.loadingScreen === true,
    };
  } catch {
    return { verification: false, photoFill: false, aiWriting: false, photoSearch: false, feed: false, loadingScreen: false };
  }
}
