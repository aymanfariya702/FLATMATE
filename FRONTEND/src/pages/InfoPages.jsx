export function AboutPage() {
  return (
    <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <div className="rounded-lg border border-[#172B4D]/12 bg-white p-6 sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#3F8178]">
          About FlatMate
        </p>
        <h1 className="mt-2 text-3xl font-bold text-[#172B4D]">
          Built for Bengaluru&apos;s Moving Community
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-[#172B4D]/80">
          FlatMate brings accommodation discovery and flatmate compatibility together
          in one place. Whether you are a student joining university, a working
          professional relocating to Bengaluru, or a property owner looking for
          reliable tenants, FlatMate is designed to make housing decisions clear,
          structured, and safe.
        </p>
      </div>
    </section>
  );
}

export function ContactPage() {
  return (
    <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <div className="rounded-lg border border-[#172B4D]/12 bg-white p-6 sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#3F8178]">
          Contact
        </p>
        <h1 className="mt-2 text-3xl font-bold text-[#172B4D]">
          Get in Touch
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-[#172B4D]/80">
          For support, safety inquiries, or property listing assistance in
          Bengaluru, please use the in-app reporting tools once signed in or reach
          out to the FlatMate project team.
        </p>
      </div>
    </section>
  );
}

export function PrivacyPage() {
  return (
    <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <div className="rounded-lg border border-[#172B4D]/12 bg-white p-6 sm:p-10">
        <h1 className="text-3xl font-bold text-[#172B4D]">Privacy Policy</h1>
        <p className="mt-4 text-sm leading-relaxed text-[#172B4D]/80">
          FlatMate collects only the account and preference details required to
          authenticate your account, match flatmate preferences, and connect
          interested users. Passwords are always hashed before storage, and session
          tokens are stored in HTTP-only cookies.
        </p>
      </div>
    </section>
  );
}

export function TermsPage() {
  return (
    <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <div className="rounded-lg border border-[#172B4D]/12 bg-white p-6 sm:p-10">
        <h1 className="text-3xl font-bold text-[#172B4D]">
          Terms and Conditions
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-[#172B4D]/80">
          Users must be 18 years or older to create an account on FlatMate.
          Property owners and seekers are expected to provide accurate listing and
          profile details. Suspicious listings or behavior can be reported for
          administrative review.
        </p>
      </div>
    </section>
  );
}
