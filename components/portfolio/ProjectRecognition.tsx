type Award = {
  slug: string; project: string; rank: number; year: number;
  competition: Text; division: Text; result: Text;
  /** Closes the project page, below the references. */
  photo?: { src: string; width: number; height: number; alt: Text; caption: Text };
};
type Text = { en: string; zh: string };

/** Competition results. The pages decide how to show them. */
const awards: Award[] = [
  {
    slug: "sigmile", project: "SIGmile", rank: 1, year: 2026,
    competition: { en: "Uni-President Business Competition", zh: "統一商業競賽" },
    division: { en: "J-Sheng track", zh: "捷盛運輸組" },
    result: { en: "Champion", zh: "冠軍" },
  },
  {
    slug: "employa", project: "EmploYA", rank: 2, year: 2026,
    competition: { en: "YTP Hackathon", zh: "YTP 黑客松" },
    division: { en: "Youth division", zh: "青年組" },
    result: { en: "Runner-up", zh: "亞軍" },
    photo: {
      src: "/projects/captures/employa-award.webp", width: 1440, height: 1080,
      alt: {
        en: "Five people on stage in front of a 2026 YTP Hackathon screen, with the second-place trophy and large award signs",
        zh: "五人站在 2026 YTP 黑客松的大螢幕前，拿著第二名獎座與大型獎牌看板",
      },
      caption: {
        en: "The team with the second-place trophy, Youth division, YTP Hackathon 2026.",
        zh: "團隊與第二名獎座合影，2026 YTP 黑客松青年組。",
      },
    },
  },
];

export function projectAward(slug: string) {
  return awards.find(award => award.slug === slug);
}

export function recognitionCount(publishedSlugs: string[]) {
  return awards.filter(award => publishedSlugs.includes(award.slug)).length;
}
