import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { ContactLine, We } from "@/components/site/Legal";
import { analyticsOn, errorReportsOn, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: `What ${SITE_NAME} stores, who sees it, and how to have it deleted.`,
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy">
      <p>
        {SITE_NAME} is run by <We />. This page explains what personal data the site handles, why, who else sees it, and what you can
        ask us to do. To contact us, use <ContactLine />.
      </p>

      <h2>Files you use in the browser tools</h2>
      <p>
        Project to Script, Format Convert, PNG / SVG Convert and the JavaScript, TypeScript and Python runners work on your device.
        The folders, images and text you give them are not sent to our servers.
      </p>

      <h2>What we store when you have an account</h2>
      <ul>
        <li>
          <b>Account details</b> from GitHub or Google when you sign in: your name, email address, profile picture address and your
          account identifier at that provider. We also keep the sign-in tokens the provider gives us, encrypted, to complete sign-in.
          We never receive your password for those services.
        </li>
        <li>
          <b>Session records</b>: a session token, its expiry (7 days), and the IP address and browser description (user agent) it was
          created from. They keep you signed in and help us spot abuse.
        </li>
        <li>
          <b>Usage counters</b>: how many server-side runs and uploads your account made in the current hour or day,
          so we can apply fair-use limits. Sign-in requests are also counted by IP address for a short time to block guessing.
        </li>
        <li>
          <b>Uploads</b>, only if you use Upload: the file names, sizes, checksums and the file contents, tied to your account and
          visible only to it. An upload is deleted after you download it with &quot;delete after download&quot; on, and in any case
          72 hours after it is finished. Unfinished uploads are deleted after 60 minutes.
        </li>
      </ul>
      <p>We do not sell personal data and we do not use it for advertising.</p>

      <h2>Code you send to a server</h2>
      <ul>
        <li>
          <b>Run Code</b> in languages other than JavaScript, TypeScript and Python sends your code and input to a code-execution
          server to run it, and returns the output. We do not save them.
        </li>
      </ul>
      <p>Do not send code that contains passwords, keys or other people&apos;s personal data to it.</p>

      {(analyticsOn() || errorReportsOn()) && (
        <>
          <h2>Statistics and error reports</h2>
          {analyticsOn() && (
            <p>
              We count visits with Plausible Analytics. It records the page address (without any query string), the page you came
              from, your browser, operating system and country, and a few named actions such as &quot;project packed&quot; or &quot;code
              run&quot; with a language or format name. It sets no cookies and does not build a profile of you. It never receives your files,
              your code or what you type. If your browser sends Do Not Track, we do not run it.
            </p>
          )}
          {errorReportsOn() && (
            <p>
              When something breaks we receive an error report from Sentry: the error message, the stack trace, the page address (without
              any query string), and your browser and device type. We switch off request bodies, cookies, headers, user details and
              session recording, so your code and files are not in the report. Sentry&apos;s servers see your IP address when they receive it.
            </p>
          )}
        </>
      )}

      <h2>Cookies and similar storage</h2>
      <p>
        We set one cookie, a session cookie, when you sign in. It is needed for the site to work, so it does not need consent. We do
        not use advertising cookies{analyticsOn() ? ", and our visit statistics use none" : " or analytics cookies"}. If that changes we will update this page and ask for
        consent where the law requires it.
      </p>

      <h2>Who else handles data</h2>
      <ul>
        <li>GitHub or Google, when you choose to sign in with them.</li>
        <li>Our database provider (MongoDB Atlas), which stores accounts, sessions, counters and uploads.</li>
        {analyticsOn() && <li>Plausible Analytics, for the visit statistics described above.</li>}
        {errorReportsOn() && <li>Sentry, for the error reports described above.</li>}
        <li>Our hosting provider, which sees the technical details of every request (such as IP address) in its logs.</li>
        <li>
          jsDelivr, a public content network. When you run Python, your browser downloads the Python runtime from it, so it sees your IP
          address.
        </li>
      </ul>
      <p>These providers may process data in countries other than yours.</p>

      <h2>Why we may use your data</h2>
      <p>
        To provide the features you ask for (account, uploads and server-side runs), to keep the service secure and within fair-use
        limits, and to meet legal duties. Where the law asks for a legal basis, these are performing our contract with you and our
        legitimate interest in running a secure service.
      </p>

      <h2>How long we keep it</h2>
      <ul>
        <li>Uploads: as described above, at most 72 hours.</li>
        <li>Sessions: until they expire after 7 days, or you sign out.</li>
        <li>Account details: until you ask us to delete your account.</li>
      </ul>

      <h2>Your choices</h2>
      <p>
        You can ask us for a copy of your data, to correct it, or to delete your account and everything tied to it. Email <ContactLine />.
        If you are in the EU, UK or a similar region you also have the rights to object to or restrict processing and to complain to your
        data protection authority.
      </p>

      <h2>Children</h2>
      <p>{SITE_NAME} is not meant for children under 16, and we do not knowingly collect their data.</p>

      <h2>Changes</h2>
      <p>
        When we change this policy we change the date above. If a change affects how we use your data we will say so on the site. See also
        the <Link href="/terms" className="text-blue-600 underline-offset-2 hover:underline dark:text-blue-400">terms of use</Link>.
      </p>
    </LegalPage>
  );
}
