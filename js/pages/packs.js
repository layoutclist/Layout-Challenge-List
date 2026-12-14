import { store } from "../main.js";
import { embed } from "../util.js";
import { fetchList } from "../content.js";
import { round, score } from "../score.js";


import Spinner from "../components/Spinner.js";
import LevelAuthors from "../components/List/LevelAuthors.js";

export default {
    components: { Spinner, LevelAuthors },
    template: `
        <main v-if="loading">
            <Spinner></Spinner>
        </main>
        <main v-else class="page-packs">
            <!-- LEFT HALF: Search + Stacked Packs -->
            <div class="packs-left">
                <input
                    type="text"
                    v-model="searchQuery"
                    placeholder="Search packs or levels..."
                    class="search-bar"
                />

                <p v-if="errorMsg" class="error-text">{{ errorMsg }}</p>

                <div class="packs-stack" v-if="filteredPacks.length">
                    <div
                        v-for="pack in filteredPacks"
                        :key="pack.name"
                        class="pack-card"
                        :class="{ open: openPackName === pack.name }"
                    >
                        <button
                            type="button"
                            class="pack-header"
                            @click="togglePack(pack)"
                        >
                            <div
                                class="pack-thumb"
                                :style="pack.coverThumbnail ? { backgroundImage: \`url(\${pack.coverThumbnail})\` } : {}"
                            ></div>

                            <div class="pack-summary">
                                <div class="pack-title-row">
                                    <span class="pack-title">{{ pack.name }}</span>
                                    <span class="pack-points">+{{ pack.points }} pts</span>
                                </div>
                                <p class="pack-preview-text">
                                    {{ pack.resolvedLevels.map(l => l.name).join(' • ') }}
                                </p>
                            </div>

                            <span class="pack-chevron">
                                {{ openPackName === pack.name ? '▲' : '▼' }}
                            </span>
                        </button>

                        <!-- Expandable Submenu -->
                        <div v-if="openPackName === pack.name" class="pack-submenu">
                            <div class="submenu-levels">
                                <button
                                    v-for="lvl in pack.resolvedLevels"
                                    :key="lvl.slug"
                                    type="button"
                                    class="submenu-level-card"
                                    :class="{ active: selectedLevelIndex === lvl.index && lvl.index !== -1 }"
                                    :style="lvl.thumbnail ? { backgroundImage: \`linear-gradient(90deg, rgba(15,15,15,0.92) 35%, rgba(15,15,15,0.45) 100%), url(\${lvl.thumbnail})\` } : {}"
                                    @click="selectLevel(lvl.index)"
                                >
                                    <span class="lvl-rank">#{{ lvl.rank }}</span>
                                    <div class="lvl-info">
                                        <span class="lvl-name">{{ lvl.name }}</span>
                                        <p>by {{ lvl.creator }} • +{{ lvl.points }} pts</p>
                                    </div>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- RIGHT HALF: Level Info (Matches List.js) -->
            <div class="packs-right">
                <div class="level" v-if="activeLevel">
                    <h1>{{ activeLevel.name }}</h1>
                    <LevelAuthors
                        :author="activeLevel.author"
                        :creators="activeLevel.creators"
                        :verifier="activeLevel.verifier"
                    ></LevelAuthors>
                    <div v-if="activeLevel.tags && activeLevel.tags.length" class="level-tags">
                        <span
                            v-for="tag in activeLevel.tags"
                            :key="tag"
                            class="tag-badge"
                        >
                            {{ tag }}
                        </span>
                    </div>
                    <iframe class="video" id="videoframe" :src="video" frameborder="0"></iframe>
                    <ul class="stats">
                        <li>
                            <div class="type-title-sm">Points when completed</div>
                            <p>{{ score(selectedLevelIndex + 1, 100, activeLevel.percentToQualify) }}</p>
                        </li>
                        <li>
                            <div class="type-title-sm">ID</div>
                            <p>{{ activeLevel.id }}</p>
                        </li>
                        <li>
                            <div class="type-title-sm">Average Enjoyment</div>
                            <p>{{ averageEnjoyment }}</p>
                        </li>
                    </ul>
                    <h2>Records</h2>
                    <p v-if="selectedLevelIndex + 1 <= 75"><strong>{{ activeLevel.percentToQualify }}%</strong> or better to qualify</p>
                    <p v-else-if="selectedLevelIndex + 1 <= 150"><strong>100%</strong> or better to qualify</p>
                    <p v-else>This level does not accept new records.</p>
                    <table class="records">
                        <tr v-for="record in activeLevel.records" class="record">
                            <td class="percent">
                                <p>{{ record.percent }}%</p>
                            </td>
                            <td class="user">
                                <a :href="record.link" target="_blank" class="type-label-lg">{{ record.user }}</a>
                            </td>
                            <td class="mobile">
                                <img v-if="record.mobile" :src="\`/assets/phone-landscape\${store.dark ? '-dark' : ''}.svg\`" alt="Mobile">
                            </td>
                            <td class="hz">
                                <p>{{ record.hz }} Enjoyment</p>
                            </td>
                        </tr>
                    </table>
                </div>
                <div v-else class="empty-level-state">
                    <p>Click a pack on the left and select a level to view its details.</p>
                </div>
            </div>
        </main>
    `,
    data: () => ({
        store,
        loading: true,
        list: [],
        packsData: [],
        searchQuery: "",
        openPackName: null,
        selectedLevelIndex: -1,
        errorMsg: "",
    }),
    computed: {
        activeLevel() {
            if (this.selectedLevelIndex < 0 || !this.list[this.selectedLevelIndex]) {
                return null;
            }
            return this.list[this.selectedLevelIndex][0];
        },
        video() {
            if (!this.activeLevel) return "";
            return embed(this.activeLevel.verification);
        },
        averageEnjoyment() {
            if (!this.activeLevel?.records || this.activeLevel.records.length === 0) {
                return "N/A";
            }
            const validRatings = this.activeLevel.records
                .map((r) => Number(r.hz))
                .filter((val) => !isNaN(val) && val <= 10 && val >= 0);

            if (validRatings.length === 0) return "N/A";
            const sum = validRatings.reduce((acc, val) => acc + val, 0);
            const avg = sum / validRatings.length;
            return Number.isInteger(avg) ? avg : avg.toFixed(1);
        },
        enrichedPacks() {
            const validLevels = resolvedLevels.filter((l) => l.index !== -1);
            const avgPoints = validLevels.length
                ? round(validLevels.reduce((sum, l) => sum + l.points, 0) / validLevels.length)
                : 0;

            return {
                ...pack,
                points: avgPoints,
                resolvedLevels,
                coverThumbnail,
            };

            return this.packsData.map((pack) => {
                const resolvedLevels = pack.levels.map((slug) => {
                    const target = slug.toLowerCase().trim();
                    const index = this.list.findIndex(([lvl, err]) => {
                        const fileSlug = (lvl?.path || err || "").toLowerCase();
                        const levelName = (lvl?.name || "").toLowerCase();
                        return (
                            fileSlug === target ||
                            levelName === target ||
                            levelName.replace(/\s+/g, "_") === target
                        );
                    });

                    if (index === -1 || !this.list[index][0]) {
                        return {
                            slug,
                            index: -1,
                            rank: "?",
                            name: slug,
                            author: "Unknown",
                            points: 0,
                            thumbnail: "",
                        };
                    }

                    const lvl = this.list[index][0];
                    const videoId = this.extractYouTubeId(lvl.verification);
                    return {
                        slug,
                        index,
                        rank: index + 1,
                        name: lvl.name,
                        author: lvl.author,
                        points: score(index + 1, 100, lvl.percentToQualify),
                        thumbnail: videoId ? `https://ytimg.com{videoId}/hqdefault.jpg` : "",
                    };
                });

                const coverThumbnail =
                    pack.thumbnail ||
                    resolvedLevels.find((l) => l.thumbnail)?.thumbnail ||
                    "";

                return {
                    ...pack,
                                        resolvedLevels,
                    coverThumbnail,
                };
            });
        },
        filteredPacks() {
            const q = this.searchQuery.toLowerCase().trim();
            if (!q) return this.enrichedPacks;

            return this.enrichedPacks.filter(
                (pack) =>
                    pack.name.toLowerCase().includes(q) ||
                    pack.resolvedLevels.some(
                        (lvl) =>
                            lvl.name.toLowerCase().includes(q) ||
                            lvl.author.toLowerCase().includes(q)
                    )
            );
        },
    },
    async mounted() {
        this.list = await fetchList();
        try {
            const res = await fetch("./data/packs/_packs.json");
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            this.packsData = await res.json();

            // Auto-open the first pack and select its first valid level
            if (this.enrichedPacks.length > 0) {
                const firstPack = this.enrichedPacks[0];
                this.openPackName = firstPack.name;
                const firstValid = firstPack.resolvedLevels.find((l) => l.index !== -1);
                if (firstValid) {
                    this.selectedLevelIndex = firstValid.index;
                }
            }
        } catch (e) {
            this.errorMsg = `Failed to load _packs.json: ${e.message}`;
        }
        this.loading = false;
    },
    methods: {
        embed,
        score,
        togglePack(pack) {
            if (this.openPackName === pack.name) {
                this.openPackName = null;
            } else {
                this.openPackName = pack.name;
                const firstValid = pack.resolvedLevels.find((l) => l.index !== -1);
                if (firstValid) {
                    this.selectedLevelIndex = firstValid.index;
                }
            }
        },
        selectLevel(index) {
            if (index !== -1) {
                this.selectedLevelIndex = index;
            }
        },
        extractYouTubeId(url) {
            if (!url) return null;
            const match = url.match(/(?:v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
            return match ? match[1] : null;
        },
    },
};

