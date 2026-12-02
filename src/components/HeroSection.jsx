"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { EditButton, useEditMode } from "@/components/EditMode";
import IDCard from "@/components/IDCard";
import { useSiteData } from "@/lib/site-context";
import { fadeUpVariant, staggerParentVariant } from "@/lib/animations";
export default function HeroSection() {
    const { data } = useSiteData();
    const { profile } = data;
    const { isEditMode } = useEditMode();
    const heroActions = profile.heroActions.filter((action) => action.label.trim() && action.href.trim());
    return (<section id="hero" className="section-shell -mt-6 sm:-mt-8">
      <div className="relative">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
          <motion.div variants={staggerParentVariant} initial="hidden" animate="visible" className="relative z-10 space-y-6 pt-20 sm:pt-24">
            {isEditMode ? (<div className="flex flex-wrap items-center gap-3">
                <EditButton section="profile" label="Edit profile / ID card"/>
              </div>) : null}

            <motion.div variants={fadeUpVariant} className="space-y-5">
              <h1 className="section-title max-w-3xl font-semibold text-[color:var(--text)]">
                {profile.name.trim() ? <span className="block">{profile.name}</span> : null}
                {profile.tagline.trim() ? <span className="text-gradient">{profile.tagline}</span> : null}
              </h1>
              {profile.intro.trim() ? (<p className="max-w-2xl text-lg leading-8 text-[color:var(--text-soft)] sm:text-xl">
                  {profile.intro}
                </p>) : null}
            </motion.div>

            {!isEditMode && heroActions.length ? (<motion.div variants={fadeUpVariant} className="flex flex-wrap gap-3">
                {heroActions.map((action) => (<Link key={`${action.label}-${action.href}`} href={action.href} className={`${action.variant === "primary" ? "btn-primary" : "btn-secondary"} px-5 py-3 text-sm`}>
                  {action.label}
                </Link>))}
              </motion.div>) : null}

          </motion.div>

          <div className="relative z-10">
            <IDCard profile={profile}/>
          </div>
        </div>

      </div>
    </section>);
}
