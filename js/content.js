import { round, score } from './score.js';

/**
 * Path to directory containing `_list.json` and all levels
 */
const dir = '/data';

export async function fetchList(customBase = '/data') {
    const base = customBase.replace(/\/+$/, '');
    const listResult = await fetch(`${base}/_list.json`);
    try {
        const list = await listResult.json();
        return await Promise.all(
            list.map(async (path, rank) => {
                const levelResult = await fetch(`${base}/${path}.json`);
                try {
                    const level = await levelResult.json();
                    return [
                        {
                            ...level,
                            path,
                            records: level.records.sort(
                                (a, b) => b.percent - a.percent,
                            ),
                        },
                        null,
                    ];
                } catch {
                    console.error(`Failed to load level #${rank + 1} ${path}.`);
                    return [null, path];
                }
            }),
        );
    } catch {
        console.error(`Failed to load list.`);
        return null;
    }
}


export async function fetchEditors() {
    try {
        const editorsResults = await fetch(`${dir}/_editors.json`);
        const editors = await editorsResults.json();
        return editors;
    } catch {
        return null;
    }
}

export async function fetchLeaderboard() {
    const list = await fetchList();

    const scoreMap = {};
    const errs = [];
    const beatenByLevel = [];

    list.forEach(([level, err], rank) => {
        if (err) {
            errs.push(err);
            beatenByLevel.push(new Set());
            return;
        }

        const beatenSet = new Set();

        // Verification
        const verifier = Object.keys(scoreMap).find(
            (u) => u.toLowerCase() === level.verifier.toLowerCase()
        ) || level.verifier;
        scoreMap[verifier] ??= {
            verified: [],
            completed: [],
            progressed: [],
            packs: [],
        };
        const { verified } = scoreMap[verifier];
        verified.push({
            rank: rank + 1,
            level: level.name,
            score: score(rank + 1, 100, level.percentToQualify),
            link: level.verification,
        });
        beatenSet.add(verifier.toLowerCase());

        // Records
        level.records.forEach((record) => {
            const user = Object.keys(scoreMap).find(
                (u) => u.toLowerCase() === record.user.toLowerCase()
            ) || record.user;
            scoreMap[user] ??= {
                verified: [],
                completed: [],
                progressed: [],
                packs: [],
            };
            const { completed, progressed } = scoreMap[user];
            if (record.percent === 100) {
                completed.push({
                    rank: rank + 1,
                    level: level.name,
                    score: score(rank + 1, 100, level.percentToQualify),
                    link: record.link,
                });
                beatenSet.add(user.toLowerCase());
                return;
            }

            progressed.push({
                rank: rank + 1,
                level: level.name,
                percent: record.percent,
                score: score(rank + 1, record.percent, level.percentToQualify),
                link: record.link,
            });
        });

        beatenByLevel.push(beatenSet);
    });

    // Load packs and award bonus points for 100% pack completion
    let packs = [];
    try {
        const packRes = await fetch("./data/packs/_pack.json");
        if (packRes.ok) {
            packs = await packRes.json();
        }
    } catch (e) {
        console.error("Failed to load packs for leaderboard", e);
    }

    packs.forEach((pack) => {
        if (!pack.levels?.length) return;

        const levelIndices = pack.levels.map((slug) => {
            const target = slug.toLowerCase().trim();
            return list.findIndex(([lvl, err]) => {
                const fileSlug = (lvl?.path || err || "").toLowerCase();
                const levelName = (lvl?.name || "").toLowerCase();
                return (
                    fileSlug === target ||
                    levelName === target ||
                    levelName.replace(/\s+/g, "_") === target
                );
            });
        });

        // Skip pack if any listed level doesn't exist on the list
        if (levelIndices.some((idx) => idx === -1)) return;

        Object.entries(scoreMap).forEach(([user, entry]) => {
            const lowerUser = user.toLowerCase();
            const beatAll = levelIndices.every((idx) =>
                beatenByLevel[idx].has(lowerUser)
            );
            if (beatAll) {
                entry.packs.push({
                    name: pack.name,
                    score: Number(pack.points) || 0,
                });
            }
        });
    });

    // Wrap in extra Object containing the user and total score
    const res = Object.entries(scoreMap).map(([user, scores]) => {
        const { verified, completed, progressed, packs } = scores;
        const total = [verified, completed, progressed, packs]
            .flat()
            .reduce((prev, cur) => prev + cur.score, 0);

        return {
            user,
            total: round(total),
            ...scores,
        };
    });

    // Sort by total score
    return [res.sort((a, b) => b.total - a.total), errs];
}

