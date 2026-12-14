import { round, score } from './score.js';

/**
 * Path to directory containing `_list.json` and all levels
 */
const dir = '/data';

export async function fetchList() {
    const listResult = await fetch(`${dir}/_list.json`);
    try {
        const list = await listResult.json();
        return await Promise.all(
            list.map(async (path, rank) => {
                const levelResult = await fetch(`${dir}/${path}.json`);
                try {
                    const level = await levelResult.json();
                    return [
                        {
                            ...level,
                            path,
                            rank: rank + 1,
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
const pendantDir = '/data/pendant';

export async function fetchPendant() {
    const listResult = await fetch(`${pendantDir}/_list.json`);
    try {
        const list = await listResult.json();
        return await Promise.all(
            list.map(async (path, rank) => {
                const levelResult = await fetch(`${pendantDir}/${path}.json`);
                try {
                    const level = await levelResult.json();
                    return [
                        {
                            ...level,
                            path,
                            rank: rank + 1,
                            records: level.records.sort(
                                (a, b) => b.percent - a.percent,
                            ),
                        },
                        null,
                    ];
                } catch {
                    console.error(`Failed to load pending level #${rank + 1} ${path}.`);
                    return [null, path];
                }
            }),
        );
    } catch {
        console.error(`Failed to load pending list.`);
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
        const verifier =
            Object.keys(scoreMap).find(
                (u) => u.trim().toLowerCase() === level.verifier.trim().toLowerCase(),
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
        beatenSet.add(verifier.trim().toLowerCase());

        // Records
        level.records.forEach((record) => {
            const user =
                Object.keys(scoreMap).find(
                    (u) => u.trim().toLowerCase() === record.user.trim().toLowerCase(),
                ) || record.user;
            scoreMap[user] ??= {
                verified: [],
                completed: [],
                progressed: [],
                packs: [],
            };
            const { completed, progressed } = scoreMap[user];
            if (Number(record.percent) === 100) {
                completed.push({
                    rank: rank + 1,
                    level: level.name,
                    score: score(rank + 1, 100, level.percentToQualify),
                    link: record.link,
                });
                beatenSet.add(user.trim().toLowerCase());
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
        const packRes = await fetch(`${dir}/packs/_packs.json`);
        if (packRes.ok) {
            packs = await packRes.json();
        }
    } catch (e) {
        console.error('Failed to load packs for leaderboard', e);
    }

    const normalize = (str) =>
        (str || '').toLowerCase().replace(/\.json$/, '').replace(/[^a-z0-9]/g, '');

        packs.forEach((pack) => {
        if (!pack.levels?.length) return;

        const levelIndices = pack.levels.map((entry) => {
            const target = normalize(entry);
            return list.findIndex(([lvl, err]) => {
                return (
                    normalize(lvl?.path) === target ||
                    normalize(err) === target ||
                    normalize(lvl?.name) === target
                );
            });
        });

        if (levelIndices.some((idx) => idx === -1)) {
            console.warn('Pack skipped (unmatched level):', pack.name, pack.levels, levelIndices);
            return;
        }

        const totalLevelScore = levelIndices.reduce((sum, idx) => {
            const lvl = list[idx][0];
            return sum + score(idx + 1, 100, lvl.percentToQualify);
        }, 0);
        const avgPackScore = round(totalLevelScore / levelIndices.length);

        Object.entries(scoreMap).forEach(([user, entry]) => {
            const lowerUser = user.trim().toLowerCase();
            const beatAll = levelIndices.every((idx) =>
                beatenByLevel[idx].has(lowerUser),
            );
            if (beatAll) {
                entry.packs.push({
                    name: pack.name,
                    score: avgPackScore,
                });
            }
        });
    });


        if (levelIndices.some((idx) => idx === -1)) {
            console.warn('Pack skipped (unmatched level):', pack.name, pack.levels, levelIndices);
            return;
        }

        Object.entries(scoreMap).forEach(([user, entry]) => {
            const lowerUser = user.trim().toLowerCase();
            const beatAll = levelIndices.every((idx) =>
                beatenByLevel[idx].has(lowerUser),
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
