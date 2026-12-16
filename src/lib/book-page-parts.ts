/** What an author can choose for each book's own page, on the books section of the Shelf design. */
export const BOOK_PAGE_STYLES: { key: string; label: string }[] = [
  { key: "side", label: "Cover beside the words" },
  { key: "above", label: "Cover above the words, centred" },
  { key: "dark", label: "Dark panel with the cover beside the words" },
];

export const BOOK_PAGE_PARTS: { key: string; label: string; hint: string }[] = [
  { key: "bpreviews", label: "What readers think", hint: "The star rating and how many readers gave it. Shows only once a book has one." },
  { key: "bpcontents", label: "Contents", hint: "The chapter titles, with the free ones marked." },
  { key: "bpfirst", label: "Read the first page", hint: "The first page of the book, right on the page." },
  { key: "bpauthor", label: "About the author", hint: "Your photo and a few words, taken from your About section." },
  { key: "bpmore", label: "More books", hint: "Your other books, under this one." },
  { key: "bpbar", label: "Buy bar on phones", hint: "The price and Buy button stay at the bottom of a phone screen." },
];
