import type { FormData, Badge } from './types';
import { SITE_URL, KAYAN_GITHUB_URL } from './siteConfig';

function encodeBadgeLabel(label: string): string {
  return label
    .replace(/-/g, '--')
    .replace(/ /g, '_')
    .replace(/\+/g, '%2B');
}

function badgeMd(b: Badge): string {
  const encoded = encodeBadgeLabel(b.label);
  let url = `https://img.shields.io/badge/${encoded}-${b.color}?style=flat-square`;
  if (b.logo) url += `&logo=${b.logo}`;
  if (b.logoColor) url += `&logoColor=${b.logoColor}`;
  return `![${b.label}](${url})`;
}

function encodeTypingLine(line: string): string {
  return encodeURIComponent(line).replace(/%20/g, '+');
}

export function generateReadme(data: FormData): string {
  const {
    typingLines,
    tagline,
    bio,
    githubUsername,
    email,
    whatIBuildLeftTitle,
    whatIBuildLeftDesc,
    whatIBuildRightTitle,
    whatIBuildRightDesc,
    achievements,
    badgeCategories,
    featuredRepos,
    goals,
    goalsYear,
    statsHeading,
    whatIBuildHeading,
    achievementsHeading,
    techStackHeading,
    footerCallout,
    footerThanks,
    shoutoutUsername,
    shoutoutMessage,
    showTrophies,
    showChart,
    showTools,
    showOpenToCollab,
    showLiveBadges,
    showCommitRank,
  } = data;

  const lines = typingLines
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean);
  const encodedLines = lines.map(encodeTypingLine).join(';');

  const typingSvgUrl = `https://readme-typing-svg.demolab.com?font=Fira+Code&size=26&duration=3500&pause=1000&color=0F3460&width=560&height=44&lines=${encodedLines}`;

  const achievementRows = achievements
    .map(a => `| ${a.emoji} | ${a.title} | ${a.scope} |`)
    .join('\n');

  const techStackSection = badgeCategories
    .filter(cat => cat.badges.length > 0)
    .map(cat => {
      const badgesMd = cat.badges.map(badgeMd).join('\n');
      return `**${cat.name}**\n${badgesMd}`;
    })
    .join('\n\n');

  const validRepos = featuredRepos.filter(r => r.trim());
  const featuredProjectRows: string[] = [];
  for (let i = 0; i < validRepos.length; i += 2) {
    const pair = validRepos.slice(i, i + 2);
    const cards = pair
      .map(repo =>
        `  <a href="https://github.com/${githubUsername}/${repo}">\n    <img src="https://gh.kayanshah.com/pin/api/pin/?username=${githubUsername}&repo=${repo}&theme=nord&bg_color=0F3460&hide_border=true" alt="${repo} repository card" />\n  </a>`
      )
      .join('\n  &nbsp;\n  \n');
    featuredProjectRows.push(`<p align="center">\n${cards}\n</p>`);
  }
  const featuredProjectsSection = featuredProjectRows.join('\n\n');

  const goalsSection = goals
    .map(g => {
      const check = g.completed ? 'x' : ' ';
      const note = g.completed && g.note ? ` *(${g.note})*` : '';
      return `- [${check}] ${g.text}${note}`;
    })
    .join('\n');

  const parts: string[] = [];

  // Header
  parts.push(`[![Typing SVG](${typingSvgUrl})](https://git.io/typing-svg)`);
  parts.push('');

  // Badges row
  const badgeLines: string[] = [];
  badgeLines.push(`<img src="https://komarev.com/ghpvc/?username=${githubUsername}&label=Profile+Views&color=007ec6&style=flat" alt="Profile Views" />`);
  badgeLines.push(`<a href="mailto:${email}"><img src="https://img.shields.io/badge/Email-007ec6?style=flat&logo=icloud&logoColor=white" alt="Email" /></a>`);
  if (showOpenToCollab) {
    badgeLines.push(`<a href="mailto:${email}"><img src="https://img.shields.io/badge/Open_to_Collaborations-007ec6?style=flat&logo=handshake&logoColor=white" alt="Open to collaborations" /></a>`);
  }
  if (showLiveBadges) {
    badgeLines.push(`<a href="https://committers.top/uk#${githubUsername}"><img src="https://user-badge.committers.top/uk/${githubUsername}.svg" alt="UK GitHub committers rank" /></a>`);
    badgeLines.push(`<img src="https://gh.kayanshah.com/badge/api/thank-you?_username=${githubUsername}&_color=007ec6" alt="Thank you badge" />`);
    badgeLines.push(`<img src="https://gh.kayanshah.com/badge/api/goal?_username=${githubUsername}&_color=007ec6" alt="Follower goal badge" />`);
    badgeLines.push(`<img src="https://gh.kayanshah.com/badge/api/stars?_username=${githubUsername}&_color=007ec6" alt="GitHub stars badge" />`);
  }
  if (showCommitRank) {
    badgeLines.push(`<img src="https://ghcommits.com/api/badge/${githubUsername}.svg" alt="GitHub commit rank" />`);
  }
  parts.push(`<p>\n${badgeLines.join('\n')}\n</p>`);
  parts.push('');
  parts.push('---');
  parts.push('');

  // Tagline
  parts.push(`> *${tagline}*`);
  parts.push('');

  // Bio
  parts.push(bio);
  parts.push('');
  parts.push('---');
  parts.push('');

  // GitHub Stats
  parts.push(`## ${statsHeading}`);
  parts.push('');
  parts.push('<p align="center">');
  parts.push(`  <img src="https://gh.kayanshah.com/streak?user=${githubUsername}&theme=nord&hide_border=true" height="99.4px" alt="${githubUsername}'s GitHub streak stats" />`);
  parts.push('  ');
  parts.push(`  <img src="https://gh.kayanshah.com/cards/api/cards/stats?username=${githubUsername}&theme=nord_dark" width="20%" alt="${githubUsername}'s GitHub stats summary" />`);
  parts.push('  ');
  parts.push(`  <img src="https://gh.kayanshah.com/cards/api/cards/most-commit-language?username=${githubUsername}&theme=nord_dark" width="20%" alt="${githubUsername}'s most-used languages" />`);
  parts.push('  ');
  parts.push(`  <img src="https://gh.kayanshah.com/cards/api/cards/productive-time?username=${githubUsername}&theme=nord_dark&utcOffset=0" width="20%" alt="${githubUsername}'s most productive time of day" />`);
  parts.push('</p>');
  parts.push('');
  parts.push('---');
  parts.push('');

  // What I Build
  parts.push(`## ${whatIBuildHeading}`);
  parts.push('');
  parts.push('<table width="100%">');
  parts.push('  <tr>');
  parts.push('    <td width="50%" valign="top">');
  parts.push(`      <b>${whatIBuildLeftTitle}</b> — ${whatIBuildLeftDesc}`);
  parts.push('    </td>');
  parts.push('    <td width="50%" valign="top">');
  parts.push(`      <b>${whatIBuildRightTitle}</b> — ${whatIBuildRightDesc}`);
  parts.push('    </td>');
  parts.push('  </tr>');
  parts.push('</table>');
  parts.push('');

  // Achievements
  if (achievements.length > 0) {
    parts.push(`## ${achievementsHeading}`);
    parts.push('| | Achievement | Scope |');
    parts.push('|:---:|:---|:---:|');
    parts.push(achievementRows);
    parts.push('');
    parts.push('');
    parts.push('---');
    parts.push('');
  }

  // Tech Stack
  if (techStackSection) {
    parts.push(`## ${techStackHeading}`);
    parts.push(' ');
    parts.push(techStackSection);
    parts.push('');
    parts.push('---');
    parts.push('');
  }

  // Featured Projects
  if (featuredProjectsSection) {
    parts.push(featuredProjectsSection);
    parts.push('');
    parts.push('---');
    parts.push('');
  }

  // Goals
  if (goals.length > 0) {
    parts.push(`## ${goalsYear} Goals`);
    parts.push(goalsSection);
    parts.push('');
    parts.push('');
    parts.push('---');
    parts.push('');
  }

  // Shoutout
  if (shoutoutUsername) {
    parts.push(`🤝 Shoutout to [**@${shoutoutUsername}**](https://github.com/${shoutoutUsername}) — ${shoutoutMessage}`);
    parts.push('');
  }

  // Footer
  if (footerCallout) {
    parts.push(footerCallout);
    parts.push('');
  }
  if (footerThanks) {
    parts.push(footerThanks);
    parts.push('');
  }
  parts.push('');

  // Activity Graph
  parts.push('<p align="center">');
  parts.push(`  <img src="https://gh.kayanshah.com/graph/graph?username=${githubUsername}&bg_color=2e3440&color=d8dee9&line=80a1c1&point=ffffff&area=true&area_color=61778f&hide_border=true" width="50%" alt="${githubUsername}'s contribution activity graph"/>`);
  parts.push('</p>');
  parts.push('');

  // Trophies
  if (showTrophies) {
    parts.push('<p align="center">');
    parts.push(`  <img src="https://github-trophies.vercel.app/?username=${githubUsername}&theme=monokai&no-frame=false&no-bg=false&margin-w=4" width="50%" alt="${githubUsername}'s GitHub trophies"/>`);
    parts.push('</p>');
    parts.push('');
  }

  // Chart
  if (showChart) {
    parts.push('<p align="center">');
    parts.push(`  <img src="https://gh.kayanshah.com/chart/80a1c1/${githubUsername}" alt="${githubUsername}'s GitHub chart" width="50%"/>`);
    parts.push('</p>');
    parts.push('');
  }

  // Tools section
  if (showTools) {
    parts.push('');
    parts.push('<details>');
    parts.push('  <summary><i>Want to use any of the dynamic tools in your README?</i></summary>');
    parts.push('  ');
    parts.push('  - 🔥 [Streak Stats](https://gh.kayanshah.com/streak/demo/) — GitHub streak card');
    parts.push('  - 📊 [Profile Summary Cards](https://gh.kayanshah.com/cards/) — Stats, languages & activity cards');
    parts.push('  - 📈 [Activity Graph](https://gh.kayanshah.com/graph/) — Contribution activity graph');
    parts.push('  - 📌 [Project Cards](https://gh.kayanshah.com/pin/) — Pinned repo cards');
    parts.push('  - 📉 [GitHub Chart API](https://gh.kayanshah.com/chart/) — Contribution chart for any colour or theme');
    parts.push('  - 💙 [Thank You Badge](https://gh.kayanshah.com/badge/api/thank-you?_username=YOUR_USERNAME) — Live follower count badge');
    parts.push('  - 🎯 [Goal Badge](https://gh.kayanshah.com/badge/api/goal?_username=YOUR_USERNAME) — Next follower goal badge');
    parts.push('  - ⭐ [Stars Badge](https://gh.kayanshah.com/badge/api/stars?_username=YOUR_USERNAME) — Total stars across all repos');
    parts.push('');
    parts.push('</details>');
  }

  // Mandatory attribution
  parts.push('');
  parts.push('---');
  parts.push('');
  parts.push(`*Created by [Kayan Shah](${KAYAN_GITHUB_URL}) · [Build your own README with README Maker](${SITE_URL})*`);

  return parts.join('\n');
}
