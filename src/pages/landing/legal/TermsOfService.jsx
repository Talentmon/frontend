import { Link } from 'react-router';
import LegalLayout from './LegalLayout';

const KEY_POINTS = [
  'Talentmon is a platform that connects companies with candidates. It is not a recruitment agency or an employer.',
  "Searching, filtering, previewing anonymous CVs and bookmarking are free. A company pays only to unlock a candidate's contact details, one credit per profile.",
  "Users enter their own information. Talentmon doesn't verify it and isn't responsible for whether a profile, CV or contact detail is true or correct.",
  'Unlocking a profile means accepting the salary clause: the candidate’s stated salary minimum is the lowest that will be offered.',
  'Credits are bought in one-time packages, priced in euros, never expire and are not refundable. There is no subscription.',
  'Anyone on a company’s team can buy credits for it, and the company is responsible for those purchases.',
  'Payments are handled by Paddle, our Merchant of Record, including invoices and VAT.',
  'Unlocked candidate data is for your own recruiting only: no scraping, reselling or sharing outside your organization.',
  'By unlocking a candidate, a company agrees that this candidate may rate and review it.',
  "Candidates own their profiles and their reviews of companies. A company can't edit or remove reviews, but it can reply once to each one.",
  'Talentmon removes a review, a reply or an answer only when it breaks the review rules, never because someone disagrees with it.',
  'You can delete your account at any time. Unused credits are forfeited when a company account is deleted.',
];

const TermsOfService = () => (
  <LegalLayout
    title="Terms of Service"
    subtitle="The rules for using Talentmon, for companies and candidates alike."
    updated="December 2026"
    keyPoints={KEY_POINTS}
  >
    <p>
      These Terms govern your use of Talentmon (the "Service"), a platform where companies search an
      anonymized pool of candidates and spend credits to unlock full candidate profiles. The Service is
      operated by Talentmon LTD (Talentmon d.o.o.), a company registered in the Republic of Serbia
      ("Talentmon", "we"). By creating an account or using the Service, you agree to these Terms.
    </p>

    <h2>1. Accounts</h2>
    <p>
      You register as either a company or a candidate. Each account has a single role, and you must provide
      accurate information. You're responsible for activity on your account and for keeping your login
      credentials secure.
    </p>

    <h2>2. What Talentmon is</h2>
    <p>
      Talentmon is a platform that connects companies with candidates. We are not a recruitment agency, an
      employer or anyone's representative, and we are not a party to any contact, negotiation or employment
      relationship between a company and a candidate. Whether and how they talk, and whether a job is offered
      or accepted, is up to them.
    </p>
    <p>
      Using the Service is free up to the point of contact. Candidates create and publish their profiles for
      free. Companies can create an account, search and filter candidates, preview anonymized CVs, bookmark
      candidates and keep notes for free. To see a candidate's name and contact details, a company unlocks the
      profile, which costs one credit.
    </p>

    <h2>3. Credits and purchases</h2>
    <p>
      Companies unlock candidate profiles by spending credits, purchased in packages for a one-time price.
      Credits do not expire and there is no subscription or recurring billing — you only pay when you choose
      to buy more credits. Credit purchases are final and non-refundable, as described in our{' '}
      <Link to="/refund-policy">Refund Policy</Link>.
    </p>
    <p>
      Prices are set in euros (EUR) and include VAT. Each company picks a payment currency in its profile. If it
      isn't EUR, Paddle charges your card in that currency, converted at Paddle's exchange rate on the day of
      the purchase, so the amount on your card statement can differ slightly from day to day. Your purchase
      history on Talentmon always shows the price in EUR. Talentmon isn't responsible for exchange-rate
      differences or for fees your bank or card issuer may charge.
    </p>
    <p>
      Any member of a company's team can buy credits for the company, either with a card saved to the company's
      account or with a new card. The company is responsible for every purchase its team members make, and only
      the account owner can remove a saved card.
    </p>

    <h2>4. Payment processing</h2>
    <p>
      Our order process is conducted by our online reseller, Paddle.com. Paddle.com Market Limited is the
      Merchant of Record for all orders placed through Talentmon, and handles payment collection, invoicing,
      and applicable sales tax / VAT. Paddle also handles customer service inquiries related to your order and
      payment. See Paddle's own{' '}
      <a href="https://www.paddle.com/legal/terms" target="_blank" rel="noreferrer">terms</a> for details on
      how they process your order.
    </p>

    <h2>5. Acceptable use</h2>
    <p>You agree not to:</p>
    <ul>
      <li>Scrape, bulk-export, or otherwise extract candidate data outside the normal use of the Service</li>
      <li>Resell, sublicense, or share unlocked candidate profiles with anyone outside your organization</li>
      <li>Use unlocked candidate data for any purpose other than legitimate recruiting</li>
      <li>Attempt to bypass the credit system or access profiles you haven't unlocked</li>
      <li>Enter false or misleading information in a profile, a CV or a company profile</li>
    </ul>

    <h2>6. Candidate content</h2>
    <p>
      Candidates own the content of their profile and CV. By publishing a profile, a candidate allows it to be
      shown (anonymized) to searching companies, and shown in full to a company that spends a credit to unlock
      it. Candidates may edit or delete their profile at any time.
    </p>
    <p>
      A candidate can download a copy of their data from the account settings at any time: their contact details
      and settings, the whole CV, the companies that unlocked them, their reviews with the replies, their
      suggestions, their messages to support, what we wrote to them and their sign-ins. The copy doesn't contain the notes and hiring
      records companies keep for themselves, or the names of companies that only opened or saved the CV. The full
      list is in our <Link to="/privacy-policy#your-rights">Privacy Policy</Link>.
    </p>

    <h2>7. Accuracy of information</h2>
    <p>
      Candidates and companies enter their own information, and each of them is responsible for it being true,
      accurate and up to date. Talentmon doesn't check or verify profiles or CVs (experience, employers,
      education, skills, certifications and anything else a candidate adds), salaries, contact details or
      company details, and isn't responsible if any of them is untrue, wrong, incomplete or out of date.
      Checking a candidate's background before hiring them is up to the company.
    </p>
    <p>
      In particular, if an unlocked candidate's email address, phone number or LinkedIn profile turns out to be
      wrong, or the candidate doesn't reply, Talentmon isn't responsible for it and the credit spent on the
      unlock isn't returned. If you believe a profile is false, tell us at{' '}
      <a href="mailto:talentmon.app@gmail.com">talentmon.app@gmail.com</a> and we'll look into it.
    </p>

    <h2>8. Salary clause</h2>
    <p>
      When a company unlocks a candidate's profile, it accepts the salary clause: the salary minimum the
      candidate has stated is the lowest salary that will be offered to them. Candidates state their salary
      minimum both net and gross, per month or per year. The unlock confirmation shows both amounts, and the
      amounts the company accepted are kept with the unlock, even if the candidate later changes their profile.
      A yearly amount includes every salary paid in the year (12, 13 or 14, as the candidate stated). If the
      stated net and gross amounts don't match under the tax rules that apply to the job, the company meets the
      clause by offering at least the stated gross amount, because the net amount depends on the candidate's
      personal tax situation, which the company doesn't control.
    </p>
    <p>
      The clause always refers to the amounts in the candidate's own currency. When a company filters salaries
      in another currency, the Service converts them at a daily exchange rate for searching only; that
      converted figure is approximate and isn't part of the clause.
    </p>

    <h2>9. Company reviews</h2>
    <p>
      By unlocking a candidate's profile, a company agrees that this candidate may rate and review it on
      the Service, from 30 days after the unlock or as soon as the company marks them as hired: the hiring
      process, communication, work culture, benefits (if the company told them about them), whether the salary
      minimum was respected, and whether they would recommend the company. Ratings and reviews appear on the
      company's profile on the Service, with the stars as the candidate gave them, and show whether the company
      hired the candidate. Reviews belong to the candidates who wrote them: a company
      can't edit or remove them, and they are not removed when a company deletes its account. If the same
      company registers again, its earlier reviews may be linked to the new account.
    </p>
    <p>
      A company can publish one reply to each review, and the candidate can answer that reply once. Whoever
      wrote the reply or the answer can't edit or delete it. A candidate can correct a review within 48 hours of
      posting it, as long as the company hasn't replied, and can update it once a year, or at once after the
      company hires them; an update hides the earlier reply and answer, and the company can reply again.
    </p>
    <p>
      Reviews, replies and answers must not contain insults or threats, discrimination, personal data of anyone
      (names, contact details or similar), spam or advertising, or content that isn't about the company or the
      review. A company can report a review of it or a candidate's answer that breaks one of these rules, and a
      candidate can report the company's reply. Talentmon can also remove such a text without a report. Talentmon
      checks the text against these rules, not who is right, and removes it only when it breaks one of them.
      Whoever wrote it is told why.
    </p>
    <p>
      A candidate whose review was removed can rewrite it once. If the rewritten review breaks a rule too, it
      stays removed, and the candidate can write a new review of that company a year later. In the same way, a
      company or a candidate whose reply or answer was removed can write one new one; if that one is removed too,
      they can write again only after the candidate updates the review. When a company's reply is removed, the
      candidate's answer to it is removed with it.
    </p>

    <h2>10. Suggestions</h2>
    <p>
      Companies and candidates can post ideas for the Service and vote on them on the Your suggestions page,
      each on a board of their own. Others see a suggestion without the name of whoever posted it; Talentmon
      can see who posted it. By
      posting a suggestion, you allow Talentmon to use the idea freely, without any obligation or payment to
      you. We may edit the status of a suggestion, reply to it, or remove posts that are offensive, off-topic
      or advertising.
    </p>

    <h2>11. Termination and account deletion</h2>
    <p>
      You may stop using the Service and delete your account at any time from your account settings, or ask us to
      delete it. We may suspend or delete accounts that violate these Terms, and remove a photo or a logo that
      does; whoever uploaded it is told why.
    </p>
    <p>
      We tell a company why its account is suspended. Until we lift the suspension, its team can't use the
      Service, the CVs it unlocked included, and its profile isn't shown to candidates. Nothing is deleted, and
      its credits stay on its balance. It can still write to support and delete its account.
    </p>
    <p>
      When a candidate account is deleted, the CV and the personal data are removed from the Service. A company
      that unlocked the profile earlier keeps the CV it got, and the candidate's reviews stay, without their name.
    </p>
    <p>
      When a company account is deleted, its profile is removed from the Service and every team member loses
      access. Any unused credits are forfeited and are not refunded (see our{' '}
      <Link to="/refund-policy">Refund Policy</Link>). Some records are kept after deletion, as described in our{' '}
      <Link to="/privacy-policy">Privacy Policy</Link>.
    </p>

    <h2>12. Cookies</h2>
    <p>
      Talentmon uses only the cookies needed to sign you in and to keep the Service working. We don't use
      advertising or tracking cookies. We count visits with Vercel Web Analytics, which works without cookies and
      doesn't identify you. If we ever add a cookie the Service doesn't need, we'll ask for your consent first.
      See our <Link to="/privacy-policy#cookies">Privacy Policy</Link>.
    </p>

    <h2>13. Disclaimer and limitation of liability</h2>
    <p>
      The Service is provided "as is." Talentmon doesn't guarantee that a company will find a candidate, that a
      candidate will find a job, or that any contact will lead to an interview or a hire, and isn't responsible
      for what companies and candidates say or do to each other. To the extent permitted by law, Talentmon's
      liability arising from your use of the Service is limited to the amount you paid us in the preceding 12
      months.
    </p>

    <h2>14. Governing law</h2>
    <p>
      These Terms are governed by the laws of the Republic of Serbia. Any dispute arising from them will be
      resolved by the competent courts of the Republic of Serbia, unless mandatory consumer protection law
      where you live gives you the right to bring it elsewhere.
    </p>

    <h2>15. Changes to these Terms</h2>
    <p>
      We may update these Terms from time to time. Continued use of the Service after a change means you
      accept the updated Terms.
    </p>
  </LegalLayout>
);

export default TermsOfService;
