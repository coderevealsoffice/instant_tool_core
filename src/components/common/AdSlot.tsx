"use client"

import { useEffect, useRef, useState } from "react"
import { useSession } from "next-auth/react"

interface AdSlotProps {
  slotId: string
  className?: string
}

export function AdSlot({ slotId, className = "" }: AdSlotProps) {
  const { status } = useSession()
  const adRef = useRef<HTMLDivElement>(null)
  const [isPro, setIsPro] = useState(false)
  const [checkedPro, setCheckedPro] = useState(false)

  const resolvedSlotId = /^\d+$/.test(slotId)
    ? slotId
    : (process.env.NEXT_PUBLIC_ADSENSE_DEFAULT_SLOT || "")
  const hasValidNumericSlot = /^\d+$/.test(resolvedSlotId)

  useEffect(() => {
    // Only query subscription status for authenticated users; anonymous visitors/crawlers are never Pro
    if (status === "unauthenticated") {
      setIsPro(false)
      setCheckedPro(true)
      return
    }
    if (status !== "authenticated") return

    let active = true
    fetch("/api/user/is-pro")
      .then((res) => res.json())
      .then((json) => {
        if (active) {
          setIsPro(Boolean(json?.isPro))
          setCheckedPro(true)
        }
      })
      .catch(() => {
        if (active) {
          setIsPro(false)
          setCheckedPro(true)
        }
      })
    return () => {
      active = false
    }
  }, [status])

  useEffect(() => {
    if (!hasValidNumericSlot || !checkedPro || isPro || !adRef.current) return

    const currentAdRef = adRef.current
    let initialized = false

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries
        if (entry.isIntersecting && !initialized) {
          setTimeout(() => {
            if (currentAdRef && currentAdRef.clientWidth > 0) {
              initialized = true
              try {
                // @ts-ignore
                ;(window.adsbygoogle = window.adsbygoogle || []).push({})
              } catch {
                // AdSense script may be blocked by user's ad blocker
              }
            }
          }, 200)
          observer.unobserve(currentAdRef)
        }
      },
      { threshold: 0 }
    )

    observer.observe(currentAdRef)
    return () => observer.disconnect()
  }, [hasValidNumericSlot, checkedPro, isPro])

  // Do not render empty placeholder boxes when AdSense Auto Ads is active or no numeric ad-unit ID is configured
  if (!hasValidNumericSlot || isPro) {
    return null
  }

  return (
    <div className={`w-full my-6 flex flex-col items-center justify-center ${className}`}>
      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-600 mb-1.5 select-none">
        Advertisement
      </span>
      <div
        ref={adRef}
        className="w-full overflow-hidden flex items-center justify-center min-h-[90px] bg-slate-50/50 dark:bg-slate-900/30 rounded-xl border border-slate-100 dark:border-slate-800/60"
      >
        <ins
          className="adsbygoogle"
          style={{ display: "block", minWidth: "250px", width: "100%", textAlign: "center" }}
          data-ad-client={process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || "ca-pub-1199452179361457"}
          data-ad-slot={resolvedSlotId}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    </div>
  )
}
