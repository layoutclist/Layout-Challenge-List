import { store } from "../main.js";
import { fetchList } from "../content.js";
import { score } from "../score.js";
import Spinner from "../components/Spinner.js";

export default {
    components: { Spinner },
    template: `
        <main v-if="loading">
            <Spinner></Spinner>
        </main>
        <main v-else class="page-packs">
            <div class="packs-container">
                <input
                    type="text"
                    v-model="searchQuery"
                    placeholder="Search packs or levels..."
                    class="search-bar"
                />

                <p v-if="errorMsg" style="color: var(--color-error); font-weight: 700;">
                    {{ errorMsg }}
                </p>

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
                            @click="togglePack(pack.name)"
                        >
                            <div
                                class="pack-thumb"
                                :style="pack.coverThumbnail ? { backgroundImage: \`url(\${pack.coverThumbnail})\` } : {}"
                            ></div>

                            <div class="pack-summary">
                                <div class="pack-title-row">
                                    <h2>{{ pack.name }}</h2>
                                    <span class="pack-points">+{{ pack.points }} pts</span>
                                </div>
                                <p class="pack-preview-text">
                                    {{ pack.resolvedLevels.map(l => l.name).join(' • ') }}
                                </p>
                            </div>

                            <div class="pack-chevron">
                                {{ openPackName === pack.name ? '▲' : '▼' }}
                            </div>
                        </button>

                        <div v-if="openPackName === pack.name" class="pack-submenu">
                            <h3>Levels ({{ pack.resolvedLevels.length }})</h3>
                          // 1. Inside <div class="submenu-levels"> in Packs.js template:
                          <div class="submenu-levels">
                                <router-link
                                    v-for="lvl in pack.resolvedLevels"
                                    :key="lvl.slug"
                                    :to="lvl.index !== -1 ? { path: '/', query: { level: lvl.index } } : '/'"
                                    class="submenu-level-card"
                                    :style="lvl.thumbnail ? { backgroundImage: \`linear-gradient(90deg, rgba(15,15,15,0.92) 35%, rgba(15,15,15,0.45) 100%), url(\${lvl.thumbnail})\` } : {}"
                                >
                                    <span class="lvl-rank">#{{ lvl.rank }}</span>
                                    <div class="lvl-info">
                                    <h4>{{ lvl.name }}</h4>
                                        <p>by {{ lvl.author }} • +{{ lvl.points }} pts</p>
                                    </div>
                                </router-link>
                            </div>
                        </div>
                    </div>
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
        errorMsg: "",
    }),
    computed: {
        enrichedPacks() {
            return this.packsData.map((pack) => {
                const resolvedLevels = pack.levels.map((slug) => {
                    const index = this.list.findIndex(([lvl, err]) => {
                        const fileSlug = lvl?.path || err;
                        return (
                            fileSlug === slug ||
                            lvl?.name?.toLowerCase().replace(/\s+/g, "_") === slug.toLowerCase()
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
            const res = await fetch("/data/packs/_packs.json");
            if (!res.ok) {
                throw new Error(`HTTP ${res.status} - Make sure /data/packs/_packs.json exists`);
            }
            this.packsData = await res.json();
        } catch (e) {
            this.errorMsg = `Failed to load _packs.json: ${e.message}`;
        }
        this.loading = false;
    },
    methods: {
        togglePack(name) {
            this.openPackName = this.openPackName === name ? null : name;
        },
        extractYouTubeId(url) {
            if (!url) return null;
            const match = url.match(/(?:v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
            return match ? match[1] : null;
        },
    },
};
