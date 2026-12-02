"use client";
import { motion } from "framer-motion";
import { EditButton, useEditMode } from "@/components/EditMode";
import { useSiteData } from "@/lib/site-context";
export default function CertificationsBlock({ items, section }) {
    const { appendCertification } = useSiteData();
    const { isEditMode, openEditor } = useEditMode();
    const handleAddCertification = async () => {
        const certificate = await appendCertification();
        openEditor("certifications", certificate.id);
    };
    const visibleItems = items
        .map((item) => ({
        ...item,
        accent: item.accent.trim() || "var(--accent)",
        badge: item.badge.trim().slice(0, 2).toUpperCase(),
        credentialId: item.credentialId.trim(),
        href: item.href.trim(),
        issued: item.issued.trim(),
        issuer: item.issuer.trim(),
        title: item.title.trim(),
    }))
        .filter((item) => item.title || item.issuer || item.credentialId)
        .sort((left, right) => left.order - right.order);
    const hasVisibleItems = visibleItems.length > 0;
    const firstCertificationId = visibleItems[0]?.id ?? items[0]?.id ?? null;
    const title = section.title.trim() || "Certifications";
    return (<section id="certifications" className="section-shell">
      <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-3xl font-semibold tracking-[-0.05em] text-[color:var(--text)] sm:text-4xl">{title}</h2>
          <div className="flex flex-wrap items-center gap-3">
            <EditButton section="certifications" itemId={firstCertificationId} label="Edit certifications"/>
            {isEditMode ? (<button type="button" onClick={() => void handleAddCertification()} className="edit-button">
                <span aria-hidden="true">+</span>
                <span>Add certificate</span>
              </button>) : null}
          </div>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {hasVisibleItems ? (visibleItems.map((item, index) => (<motion.article key={item.id} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.25 }} transition={{ duration: 0.45, delay: index * 0.05, ease: [0.22, 1, 0.36, 1] }} className="relative flex min-h-[19rem] flex-col overflow-hidden rounded-[1.5rem] border border-[color:var(--line)] bg-[color:var(--bg-elevated)]/70 p-5 shadow-[0_18px_46px_rgba(0,0,0,0.12)] backdrop-blur sm:p-6">
                <div className="absolute inset-x-0 top-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${item.accent}, transparent)` }}/>

                <div className="flex items-start justify-end gap-3">
                  <EditButton section="certifications" itemId={item.id} label="Edit"/>
                </div>

                <div className="flex flex-1 flex-col pt-2">
                  <p className="font-mono text-[0.68rem] uppercase tracking-[0.26em] text-[color:var(--text-soft)]">
                    Certificate
                  </p>
                  <h3 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-[color:var(--text)]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm font-medium text-[color:var(--text-soft)]">
                    {item.issuer || "Add issuer"}
                  </p>

                  <dl className="mt-6 grid grid-cols-2 gap-x-5 gap-y-3">
                    <div>
                      <dt className="font-mono text-[10px] uppercase tracking-[0.22em] text-[color:var(--text-soft)]">Issued</dt>
                      <dd className="mt-1.5 text-sm font-medium text-[color:var(--text)]">{item.issued || "Add date"}</dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[10px] uppercase tracking-[0.22em] text-[color:var(--text-soft)]">
                        Credential
                      </dt>
                      <dd className="mt-1.5 truncate font-mono text-sm font-medium text-[color:var(--text)]">
                        {item.credentialId || "Add ID"}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-auto pt-6">
                    {item.href ? (<a href={item.href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[color:var(--text)] underline-offset-4 transition hover:text-[color:var(--accent)] hover:underline">
                        View certificate
                        <span aria-hidden="true">↗</span>
                      </a>) : (<p className="text-sm leading-6 text-[color:var(--text-soft)]">
                        Add a verification link in edit mode.
                      </p>)}
                  </div>
                </div>
              </motion.article>))) : (<div className="md:col-span-2 xl:col-span-3">
              <div className="rounded-[1.75rem] border border-dashed border-[color:var(--line)] bg-black/10 px-5 py-6 text-sm leading-7 text-[color:var(--text-soft)]">
                No certifications added yet. Use the edit button above to add a new certificate without losing this section.
              </div>
            </div>)}
      </div>
    </section>);
}
