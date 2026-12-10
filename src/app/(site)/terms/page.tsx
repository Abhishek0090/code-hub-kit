import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { ContactLine, We } from "@/components/site/Legal";
import { signInMandatory } from "@/lib/access";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of use",
  description: `The rules for using ${SITE_NAME}.`,
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use">
      <p>
        These terms apply when you use {SITE_NAME}, which is run by <We />. By using the site you agree to them. If you do not agree, do
        not use it.
      </p>

      <h2>The service</h2>
      <p>
        {SITE_NAME} offers developer tools. Most run in your browser. {signInMandatory() ? "You need an account to use them, and there are" : "Some, such as cloud upload and running code on the server, need an account and there are"} fair-use limits per account. We may change the limits, change the tools or stop offering one at
        any time.
      </p>

      <h2>Your account</h2>
      <p>
        You sign in with your email address and a password. Keep your account secure and tell us if you think someone else used it. You are responsible for
        what happens under your account. You must be at least 16.
      </p>

      <h2>What you must not do</h2>
      <ul>
        <li>Break the law, or upload or run anything illegal or that infringes other people&apos;s rights.</li>
        <li>Upload or run malware, or use the server-side tools to attack, scan or overload any system.</li>
        <li>Mine cryptocurrency or use the service for work unrelated to its purpose.</li>
        <li>Get around the limits, for example with several accounts, or send automated traffic to the site or its API.</li>
        <li>Try to access another person&apos;s account, uploads or data.</li>
      </ul>
      <p>We may remove content, limit or suspend an account, or block access if you break these rules or put the service at risk.</p>

      <h2>Your content</h2>
      <p>
        You keep all rights to your files and code. You give us permission to store, process and transmit them only as far as needed to
        provide the feature you use, for example to hold an upload until you download it, or to send code to the execution server
        to run it. You confirm that you have the right to use what you upload.
      </p>
      <p>
        Uploads are temporary transfers, not storage. They are deleted after a verified download or after 72 hours. Keep your own copy of
        anything you care about.
      </p>

      <h2>Generated scripts</h2>
      <p>
        A script made by
        Project to Script writes files to your machine when you run it: only run scripts from sources you trust, and check the folder it
        writes to.
      </p>

      <h2>No warranty</h2>
      <p>
        The service is provided &quot;as is&quot; and &quot;as available&quot;. We do not promise that it will be uninterrupted, error-free
        or fit for a particular purpose, or that data will not be lost.
      </p>

      <h2>Liability</h2>
      <p>
        To the extent the law allows, we are not liable for indirect or consequential loss, lost data, lost profits or business
        interruption arising from your use of the service. Our total liability for any claim is limited to the amount you paid us in the
        12 months before it, which is zero for the free service. Nothing here limits liability that cannot be limited by law, and your
        rights as a consumer under the law where you live stay as they are.
      </p>

      <h2>Ending</h2>
      <p>
        You can stop using the service at any time and ask us to delete your account (see the{" "}
        <Link href="/privacy" className="text-blue-600 underline-offset-2 hover:underline dark:text-blue-400">privacy policy</Link>). We may end or
        suspend your access as described above.
      </p>

      <h2>Changes and contact</h2>
      <p>
        We may update these terms and will change the date above when we do. Using the site after a change means you accept the new
        terms. These terms are governed by the law of the place where the operator is established, unless your local consumer law says
        otherwise. Questions: <ContactLine />.
      </p>
    </LegalPage>
  );
}
