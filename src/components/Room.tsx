import type { ReactNode } from 'react'
import { Backdrop } from './Backdrop'

interface RoomProps {
  light?: number // 0 is night, 1 is sunrise
  dim?: boolean
  top?: ReactNode // in front of the window
  object?: ReactNode // stands on the bench, as tall as the window leaves room for
  children: ReactNode // on the front of the bench, which stays dark whatever the light
}

const LIT = 'absolute inset-0 motion-safe:transition-opacity motion-safe:duration-1000'

// The one place both halves of the app happen in: a window, a bench, and something on it.
export function Room({ light = 0, dim, top, object, children }: RoomProps) {
  const steps = Math.round(light * 100) / 100
  return (
    <div className="flex min-h-dvh w-full flex-col bg-bench text-paper">
      <div className={`relative flex flex-1 flex-col ${object ? 'min-h-44' : 'min-h-36'}`}>
        <div className="absolute inset-0 overflow-hidden bg-night">
          <Backdrop light={steps} />
          <div className={`${LIT} bg-night ${dim ? 'opacity-70' : 'opacity-0'}`} />
        </div>
        {top && <div className="relative px-6 pt-16 text-center sm:pt-5">{top}</div>}
        {object && (
          <div className="relative min-h-24 flex-1">
            <div className="absolute inset-x-0 -bottom-7 top-3 z-10 flex items-end justify-center">
              <div className="aspect-200/220 max-h-140 h-full">{object}</div>
            </div>
          </div>
        )}
      </div>

      <div className="relative h-11 shrink-0 bg-linear-to-b from-[#7a5642] to-[#4a3126] shadow-[0_10px_18px_#0007]">
        <svg aria-hidden="true" viewBox="0 0 1600 44" preserveAspectRatio="none" className="absolute inset-0 size-full">
          <path
            d="M0 9Q400 4 800 10T1600 7M0 19Q300 25 760 18T1600 22M0 31Q520 26 900 33T1600 30M0 39Q420 42 1000 38T1600 40"
            className="fill-none stroke-[#2c1a13]"
            strokeOpacity=".45"
            strokeWidth="1.5"
          />
        </svg>
        <div className={`${LIT} bg-linear-to-b from-[#ffd2b0] to-transparent`} style={{ opacity: dim ? 0 : steps * 0.45 }} />
        <div className={`${LIT} bg-[#1a100c] ${dim ? 'opacity-60' : 'opacity-0'}`} />
        <div className="absolute inset-x-0 bottom-0 h-px bg-[#a57a60]/60" />
      </div>

      <div className="relative flex flex-col items-center px-6 pb-8 pt-6">
        <svg
          aria-hidden="true"
          viewBox="0 0 1600 400"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full fill-none stroke-black"
        >
          <path d="M0 133H1600M0 268H1600M430 0V133M1240 133V268M640 268V400" strokeOpacity=".5" strokeWidth="2" />
          <path
            d="M0 30Q500 12 900 34T1600 26M0 62Q300 78 800 58T1600 70M0 98Q600 88 1000 104T1600 94M0 160Q400 172 860 156T1600 166M0 200Q520 184 980 206T1600 196M0 238Q360 246 900 232T1600 244M0 300Q460 288 900 306T1600 298M0 338Q600 352 1100 332T1600 344"
            strokeOpacity=".22"
          />
        </svg>
        {/* The light that falls from the window onto the front. */}
        <div
          className={`${LIT} bg-[radial-gradient(60%_90%_at_50%_0,#8a5b43,transparent)]`}
          style={{ opacity: dim ? 0.1 : 0.4 + steps * 0.35 }}
        />
        <div className="relative flex w-full flex-col items-center">{children}</div>
      </div>
    </div>
  )
}
