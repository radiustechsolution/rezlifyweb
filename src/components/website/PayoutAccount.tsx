"use client";

import { VerifyFlow } from "@/components/verify/VerifyFlow";
import { studioHref } from "@/lib/studio-host";
import { BookFrame } from "./book/BookFrame";

const PAGE = "/account/website/payouts";

/** Where a Studio user adds the bank account their money is paid into: the same ID check and bank step as everywhere else. */
export function PayoutAccount() {
  return (
    <BookFrame title="Get paid" sub="Your bank account for payouts" backHref={studioHref("/studio")} backLabel="Back to Studio" next={PAGE}>
      <div className="min-h-0 flex-1 overflow-y-auto rounded-[18px] border border-line bg-card p-4 shadow-card sm:p-6">
        <div className="mx-auto max-w-2xl">
          <p className="mb-5 mt-0 text-sm text-muted">
            Sales from your website and your books are paid into this account. We check your ID once, so money can only go to you, and the bank account must be in your name.
          </p>
          <VerifyFlow studio next={PAGE} doneHref={studioHref("/account/website/earnings")} doneLabel="See my earnings" />
        </div>
      </div>
    </BookFrame>
  );
}
