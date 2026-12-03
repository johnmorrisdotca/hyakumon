# Agents: hyakumon (百紋)

The gallery site for [@johnmorrisdotca/kamon-crests](https://github.com/johnmorrisdotca/kamon-crests), live at https://hyakumon.com (Vercel project `hyakumon`, SPXIS Hobby team).

- **Ports.** Only 8925 to 8949 (this project's block): 8925 dev, 8926 tests and screenshots, 8927–8929 the three design concepts, 8930 and up anything else. Every server names its port.
- **Hosted on Vercel, static only** (John, 2026-12-03: hyakumon is a Vercel site; GitHub Pages is only for the kamon-crests package demo). Vercel project `hyakumon` on the SPXIS Hobby team. No server rendering, API routes, middleware or image optimisation: the site must use no Function CPU. Deploy from the Mac with `vercel deploy --prod`, one deploy per batch of changes; keep the live deployment and one previous, nothing older.
- **Crests come only from the kamon-crests package** (its SVGs, constructions and animations). No crest pictures from anywhere else.
- **Words in both languages.** Anything a visitor reads is in English and Japanese.
- **No tool or model names** in commits, code, comments or docs.
