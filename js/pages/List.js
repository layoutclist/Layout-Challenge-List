import { store } from "../main.js";
import { embed } from "../util.js";
import { score } from "../score.js";
import { fetchEditors, fetchList } from "../content.js";

import Spinner from "../components/Spinner.js";
import LevelAuthors from "../components/List/LevelAuthors.js";

const roleIconMap = {
    owner: "crown",
    admin: "user-gear",
    helper: "user-shield",
    dev: "code",
    trial: "user-lock",
    Angler: "Anglerfish", 
    Bepos: "Bepos", 
    Spider: "DiamantSpider", 
};

export default {
    components: { Spinner, LevelAuthors },
    template: `
        <main v-if="loading">
            <Spinner></Spinner>
        </main>
        <main v-else class="page-list">
            <div class="list-container">
                <input
                    type="text"
                    v-model="searchQuery"
                    placeholder="Search levels, creators, verifiers, or tags..."
                    class="search-bar"
                />
                <div v-if="allTags.length" class="tag-dropdown-wrapper">
                    <button
                        type="button"
                        class="tag-dropdown-btn"
                        @click="dropdownOpen = !dropdownOpen"
                    >
                        <span>
                            {{ selectedTags.length ? \`Tags (\${selectedTags.length} selected)\` : 'Filter by tags...' }}
                        </span>
                        <span>{{ dropdownOpen ? '▲' : '▼' }}</span>
                    </button>
                    <div v-if="dropdownOpen" class="tag-dropdown-menu">
                        <label
                            v-for="tag in allTags"
                            :key="tag"
                            class="tag-dropdown-item"
                            :class="{ 'active': selectedTags.includes(tag) }"
                        >
                            <input
                                type="checkbox"
                                :checked="selectedTags.includes(tag)"
                                @change="toggleTag(tag)"
                            />
                            <span>{{ tag }}</span>
                        </label>
                    </div>
                    <div v-if="selectedTags.length" class="active-tag-chips">
                        <button
                            v-for="tag in selectedTags"
                            :key="tag"
                            type="button"
                            class="active-chip"
                            @click="toggleTag(tag)"
                        >
                            {{ tag }} ✕
                        </button>
                        <button
                            type="button"
                            class="clear-tags-btn"
                            @click="selectedTags = []"
                        >
                            Clear all
                        </button>
                    </div>
                </div>
                <table class="list" v-if="list">
                    <tr v-for="({ entry: [level, err], i }) in filteredList" :key="i">
                        <td class="rank">
                            <p v-if="i + 1 <= 150" class="type-label-lg">#{{ i + 1 }}</p>
                            <p v-else class="type-label-lg">Legacy</p>
                        </td>
                        <td class="level" :class="{ 'active': selected == i, 'error': !level }">
                            <button @click="selected = i">
                                <span class="type-label-lg">{{ level?.name || \`Error (\${err}.json)\` }}</span>
                            </button>
                        </td>
                    </tr>
                </table>
            </div>
            <div class="level-container">
                <div class="level" v-if="level">
                    <h1>{{ level.name }}</h1>
                    <LevelAuthors :author="level.author" :creators="level.creators" :verifier="level.verifier"></LevelAuthors>
                    <div v-if="level.tags && level.tags.length" class="level-tags">
                        <button
                            v-for="tag in level.tags"
                            :key="tag"
                            type="button"
                            class="tag-badge"
                            :class="{ 'active': selectedTags.includes(tag) }"
                            @click="toggleTag(tag)"
                        >
                            {{ tag }}
                        </button>
                    </div>
                    <iframe class="video" id="videoframe" :src="video" frameborder="0"></iframe>
                    <ul class="stats">
                        <li>
                            <div class="type-title-sm">Points when completed</div>
                            <p>{{ score(selected + 1, 100, level.percentToQualify) }}</p>
                        </li>
                        <li>
                            <div class="type-title-sm">ID</div>
                            <p>{{ level.id }}</p>
                        </li>
                        <li>
                            <div class="type-title-sm">Average Enjoyment</div>
                            <p>{{ averageEnjoyment }}</p>
                        </li>
                    </ul>
                    <h2>Records</h2>
                    <p v-if="selected + 1 <= 75"><strong>{{ level.percentToQualify }}%</strong> or better to qualify</p>
                    <p v-else-if="selected + 1 <= 150"><strong>100%</strong> or better to qualify</p>
                    <p v-else>This level does not accept new records.</p>
                    <table class="records">
                        <tr v-for="record in level.records" class="record">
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
                <div v-else class="level" style="height: 100%; justify-content: center; align-items: center;">
                    <p>(ノಠ益ಠ)ノ彡┻━┻</p>
                </div>
            </div>
            <div class="meta-container">
                <div class="meta">
                    <div class="errors" v-show="errors.length > 0">
                        <p class="error" v-for="error of errors">{{ error }}</p>
                    </div>
                    <div class="og">
                        <p class="type-label-md">Website layout made by <a href="https://pages.dev" target="_blank">TheShittyList</a></p>
                    </div>
                    <template v-if="editors">
                        <h3>List Editors</h3>
                        <ol class="editors">
                            <li v-for="editor in editors">
                                <img :src="\`/assets/\${roleIconMap[editor.role]}\${store.dark ? '-dark' : ''}.svg\`" :alt="editor.role">
                                <a v-if="editor.link" class="type-label-lg link" target="_blank" :href="editor.link">{{ editor.name }}</a>
                                <p v-else>{{ editor.name }}</p>
                            </li>
                        </ol>
                    </template>
                    <h3>Submission Requirements</h3>
                    <p>
                        Achieved the record without using hacks (however, FPS bypass is allowed, up to 360fps)
                    </p>
                    <p>
                        Achieved the record on the level that is listed on the site - please check the level ID before you submit a record
                    </p>
                    <p>
                        Have either source audio or clicks/taps in the video. Edited audio only does not count
                    </p>
                    <p>
                        The recording must have a previous attempt and entire death animation shown before the completion, unless the completion is on the first attempt. Everyplay records are exempt from this
                    </p>
                    <p>
                        The recording must also show the player hit the endwall, or the completion will be invalidated.
                    </p>
                    <p>
                        Do not use secret routes or bug routes
                    </p>
                    <p>
                        Do not use easy modes, only a record of the unmodified level qualifies
                    </p>
                    <p>
                        Once a level falls onto the Legacy List, we accept records for it for 24 hours after it falls off, then afterwards we never accept records for said level
                    </p>
                </div>
            </div>
        </main>
    `,
    data: () => ({
        list: [],
        editors: [],
        loading: true,
        selected: 0,
        errors: [],
        roleIconMap,
        store,
        searchQuery: "",
        selectedTags: [],
        dropdownOpen: false,
    }),
    computed: {
        level() {
            return this.list[this.selected][0];
        },
        video() {
            if (!this.level.showcase) {
                return embed(this.level.verification);
            }

            return embed(
                this.toggledShowcase
                    ? this.level.showcase
                : this.level.verification
            );
        },
            averageEnjoyment() {
            if (!this.level?.records || this.level.records.length === 0) {
                return "N/A";
            }

            const validRatings = this.level.records
                .map((r) => Number(r.hz))
                .filter((val) => !isNaN(val) && val <= 10 && val >= 0);

            if (validRatings.length === 0) {
                return "N/A";
            }

            const sum = validRatings.reduce((acc, val) => acc + val, 0);
            const avg = sum / validRatings.length;

            return Number.isInteger(avg) ? avg : avg.toFixed(1);
        },
        allTags() {
            const tagSet = new Set();
            this.list.forEach(([level]) => {
                if (level?.tags) {
                    level.tags.forEach((tag) => tagSet.add(tag));
                }
            });
            return Array.from(tagSet).sort();
        },
        filteredList() {
            const query = this.searchQuery.toLowerCase().trim();
            return this.list
                .map((entry, i) => ({ entry, i }))
                .filter(({ entry: [level] }) => {
                    if (!level) return false;

                    if (
                        this.selectedTags.length > 0 &&
                        !this.selectedTags.every((tag) => level.tags?.includes(tag))
                    ) {
                        return false;
                    }

                    if (!query) return true;

                    const nameMatch = level.name?.toLowerCase().includes(query);
                    const authorMatch = level.author?.toLowerCase().includes(query);
                    const verifierMatch = level.verifier?.toLowerCase().includes(query);
                    const creatorsMatch = level.creators?.some((c) =>
                        c.toLowerCase().includes(query)
                    );
                    const tagsMatch = level.tags?.some((tag) =>
                        tag.toLowerCase().includes(query)
                    );

                    return nameMatch || authorMatch || verifierMatch || creatorsMatch || tagsMatch;
                });
        },
    },
    async mounted() {
    this.list = await fetchList();
    this.editors = await fetchEditors();

    if (!this.list) {
        this.errors = [
            "Failed to load list. Retry in a few moments.",
        ];
    } else {
        this.errors.push(
            ...this.list
                .filter(([, err]) => err)
                .map(([, err]) => `Failed to load level. (${err}.json)`)
        );
        if (!this.editors) {
            this.errors.push("Failed to load list editors.");
        }

        // Select the level passed in the URL query (?level=...)
        const levelParam = Number(this.$route?.query?.level);
        if (!isNaN(levelParam) && levelParam >= 0 && levelParam < this.list.length) {
            this.selected = levelParam;
        }
    }

    this.loading = false;
},

    methods: {
        embed,
        score,
        toggleTag(tag) {
            const idx = this.selectedTags.indexOf(tag);
            if (idx === -1) {
                this.selectedTags.push(tag);
            } else {
                this.selectedTags.splice(idx, 1);
            }
        },
    },
};
