import Image from "next/image";
import { site } from "@/lib/site";

const FOUNDER_NAME = "Olumide Oludowole";
const FOUNDER_PAGE = `${site.owner.url}/oludowole-olumide`;
const LINKEDIN = "https://www.linkedin.com/in/olumide-oludowole-164318218/";
const FACEBOOK = "https://www.facebook.com/oludowoleolumide";

/** Google data that ties Rezlify, its founder and Radius Tech Solutions together. */
export function founderJsonLd() {
  const base = site.url.replace(/\/$/, "");
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${base}/#organization`,
    name: site.name,
    url: base,
    logo: `${base}/icon-512.png`,
    description: site.description,
    sameAs: ["https://www.linkedin.com/company/rezlify/"],
    founder: {
      "@type": "Person",
      "@id": `${FOUNDER_PAGE}#person`,
      name: FOUNDER_NAME,
      alternateName: ["Oludowole Olumide"],
      url: FOUNDER_PAGE,
      image: `${base}/founder/oludowole-olumide.jpg`,
      jobTitle: "Founder and CEO",
      sameAs: [LINKEDIN, FACEBOOK],
    },
    parentOrganization: {
      "@type": "Organization",
      "@id": `${site.owner.url}/#organization`,
      name: site.owner.legalName,
      url: site.owner.url,
      sameAs: ["https://www.linkedin.com/company/radius-tech-solutions-ltd/"],
    },
  };
}

export function FounderBlock() {
  return (
    <section className="mt-12 flex flex-col gap-5 rounded-2xl border border-line bg-card p-5 sm:flex-row sm:items-center sm:p-6">
      <Image
        src="/founder/oludowole-olumide.jpg"
        alt={`${FOUNDER_NAME}, Founder of Rezlify and CEO of ${site.owner.legalName}`}
        width={160}
        height={160}
        className="size-28 shrink-0 rounded-2xl object-cover sm:size-32"
      />
      <div>
        <p className="text-sm font-semibold text-muted">Founder</p>
        <h2 className="mt-0.5 text-xl font-bold">{FOUNDER_NAME}</h2>
        <p className="mt-2 text-sm text-muted">
          {FOUNDER_NAME} is the Founder of {site.name} and CEO of {site.owner.legalName}. He started {site.name} to make digital opportunities more
          accessible, so people can build, grow, create and earn without being limited by technical skills or resources.
        </p>
        <a
          href={LINKEDIN}
          target="_blank"
          rel="noopener noreferrer"
          className="mr-5 mt-3 inline-block text-sm font-semibold underline underline-offset-4"
        >
          LinkedIn
        </a>
        <a
          href={FOUNDER_PAGE}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-block text-sm font-semibold underline underline-offset-4"
        >
          More about {FOUNDER_NAME}
        </a>
      </div>
    </section>
  );
}
