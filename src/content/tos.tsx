import type { ReactNode } from 'react'

export interface TosSection {
  title: string
  content: ReactNode
}

export const tosSections: TosSection[] = [
  {
    title: 'BEFORE ORDERING',
    content:
      'If you have any questions that are not answered or specified in this document, please let me know.',
  },
  {
    title: 'ABOUT COMMISSIONS',
    content: (
      <>
        These artworks are created for personal use only. You may not reproduce them for financial gain.<br />
        If you want to sell the illustration at events, use it for a YouTube channel or Twitch, or make any other use beyond personal use, an additional fee will apply.<br />
        I usually take 1–3 weeks to finish a commission. If it takes longer, I will let you know.<br />
        If you need the commission by a specific date, we can discuss it; a rush fee will apply.
      </>
    ),
  },
  {
    title: 'PROCESS',
    content: (
      <>
        A work-in-progress sketch will be delivered first so you can check that everything is OK before we continue.<br />
        Changes can be made during the WIP step. If the changes are major, an additional fee will apply.<br />
        Please be as specific as possible in your commission description to avoid these inconveniences.<br />
        Once the sketch and base colors are approved, I will continue working on your commission until it is finished.
      </>
    ),
  },
  {
    title: 'PAYMENT',
    content: (
      <>
        Payment is through PayPal.<br />
        Once the commission starts, there is no refund, so please keep this in mind.<br />
        A full refund will only be issued if, for some reason, I can no longer work on your commission.<br />
        A small additional fee applies to PayPal payments (detailed in the invoice).<br />
        Payment is upfront. I will add you to the waitlist and start your commission once payment is received.
      </>
    ),
  },
  {
    title: 'I WILL DRAW',
    content: (
      <>
        OCs<br />
        Fanart<br />
        Furry<br />
        NSFW<br />
        Simple armor
      </>
    ),
  },
  {
    title: 'I WILL NOT DRAW',
    content: (
      <>
        Mecha<br />
        Heavy armor / Weapons<br />
        Pets<br />
        Muscular characters
      </>
    ),
  },
]
