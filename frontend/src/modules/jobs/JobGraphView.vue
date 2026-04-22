<template>
  <div class="relation-map">
    <section v-if="verticalEdges.length" class="map-section">
      <div class="map-section__title">垂直晋升</div>
      <div class="vertical-list">
        <article v-for="edge in verticalEdges" :key="edge.key" class="vertical-path">
          <div class="job-node">{{ edge.sourceName }}</div>
          <div class="vertical-connector">
            <span>{{ edge.label }}</span>
          </div>
          <div class="job-node job-node--target">{{ edge.targetName }}</div>
        </article>
      </div>
    </section>

    <section v-if="horizontalEdges.length" class="map-section">
      <div class="map-section__title">水平转岗</div>
      <div class="horizontal-list">
        <article v-for="edge in horizontalEdges" :key="edge.key" class="horizontal-path">
          <div class="job-node">{{ edge.sourceName }}</div>
          <div class="horizontal-connector">
            <span>{{ edge.label }}</span>
          </div>
          <div class="job-node job-node--target">{{ edge.targetName }}</div>
        </article>
      </div>
    </section>

    <el-empty v-if="!displayEdges.length" description="暂无岗位关系图谱" />

    <div v-if="displayEdges.length" class="relation-grid">
      <article v-for="edge in displayEdges" :key="`card-${edge.key}`" class="relation-card">
        <div class="relation-card__head">
          <strong>{{ edge.sourceName }}</strong>
          <span>{{ edge.label }}</span>
          <strong>{{ edge.targetName }}</strong>
        </div>
        <ul v-if="edge.suggestions.length">
          <li v-for="suggestion in edge.suggestions" :key="suggestion">{{ suggestion }}</li>
        </ul>
      </article>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { JobGraphEdge, JobGraphNode } from '@/types/domain';

const props = defineProps<{
  nodes: JobGraphNode[];
  edges: JobGraphEdge[];
}>();

const nodeNameMap = computed(() =>
  Object.fromEntries(props.nodes.map((item) => [item.id, item.name]))
);

const centerNode = computed(() => props.nodes.find((item) => item.type === 'center') ?? props.nodes[0] ?? null);

const displayEdges = computed(() =>
  props.edges.map((edge, index) => ({
    ...edge,
    key: `${edge.source}-${edge.target}-${edge.relationType}-${index}`,
    label: normalizeRelationLabel(edge.relationType),
    sourceName: findNode(edge.source),
    targetName: findNode(edge.target),
    suggestions: edge.suggestions.filter(Boolean)
  }))
);

const verticalEdges = computed(() =>
  displayEdges.value
    .filter((edge) => edge.label === '垂直')
    .map((edge) => ({
      ...edge,
      sourceName: findNode(edge.target),
      targetName: findNode(edge.source)
    }))
);

const horizontalEdges = computed(() => {
  const centerId = centerNode.value?.id;
  const centerName = centerNode.value?.name;
  const seen = new Set<string>();

  return displayEdges.value
    .filter((edge) => edge.label === '水平' && centerId && (edge.source === centerId || edge.target === centerId))
    .map((edge) => {
      const relatedId = edge.source === centerId ? edge.target : edge.source;
      return {
        ...edge,
        relatedId,
        sourceName: centerName ?? findNode(edge.source),
        targetName: findNode(relatedId)
      };
    })
    .filter((edge) => {
      if (seen.has(edge.relatedId)) {
        return false;
      }
      seen.add(edge.relatedId);
      return true;
    });
});

function findNode(id: string) {
  return nodeNameMap.value[id] ?? id;
}

function normalizeRelationLabel(relationType: string) {
  const value = relationType.trim().toLowerCase();
  if (value.includes('vertical') || relationType.includes('垂直') || relationType.includes('晋升') || relationType.includes('进阶')) {
    return '垂直';
  }
  if (value.includes('horizontal') || relationType.includes('水平') || relationType.includes('转岗')) {
    return '水平';
  }
  return relationType || '关系';
}
</script>

<style scoped lang="scss">
.relation-map {
  display: grid;
  gap: 18px;
}

.map-section {
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  padding: 18px;
  background: color-mix(in srgb, var(--bg-elevated) 74%, transparent 26%);
}

.map-section__title {
  color: var(--text-strong);
  font-weight: 800;
  margin-bottom: 16px;
}

.vertical-list,
.horizontal-list {
  display: grid;
  gap: 16px;
}

.horizontal-list {
  justify-items: center;
}

.vertical-path {
  display: grid;
  justify-items: center;
  gap: 0;
}

.horizontal-path {
  display: grid;
  grid-template-columns: minmax(120px, 180px) 96px minmax(120px, 180px);
  justify-content: center;
  align-items: center;
  gap: 0;
  width: 100%;
}

.job-node {
  width: min(100%, 180px);
  min-height: 46px;
  padding: 10px 14px;
  border-radius: 8px;
  border: 1px solid color-mix(in srgb, var(--primary) 36%, var(--line));
  background:
    linear-gradient(180deg, color-mix(in srgb, var(--primary) 22%, transparent), color-mix(in srgb, var(--bg-elevated) 88%, transparent)),
    var(--bg-elevated);
  color: var(--text-strong);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.45;
  text-align: center;
  overflow-wrap: anywhere;
  display: grid;
  place-items: center;
}

.job-node--target {
  border-color: color-mix(in srgb, var(--accent) 42%, var(--line));
  background:
    linear-gradient(180deg, color-mix(in srgb, var(--accent) 20%, transparent), color-mix(in srgb, var(--bg-elevated) 88%, transparent)),
    var(--bg-elevated);
}

.vertical-connector {
  min-height: 58px;
  width: 2px;
  background: var(--line-strong);
  position: relative;
  display: grid;
  place-items: center;
}

.vertical-connector::after {
  content: "";
  position: absolute;
  top: -1px;
  width: 0;
  height: 0;
  border-left: 6px solid transparent;
  border-right: 6px solid transparent;
  border-bottom: 8px solid var(--line-strong);
}

.horizontal-connector {
  height: 2px;
  width: 100%;
  background: var(--line-strong);
  position: relative;
  display: grid;
  place-items: center;
}

.horizontal-connector::after {
  content: "";
  position: absolute;
  right: -1px;
  width: 0;
  height: 0;
  border-top: 6px solid transparent;
  border-bottom: 6px solid transparent;
  border-left: 8px solid var(--line-strong);
}

.vertical-connector span,
.horizontal-connector span {
  padding: 4px 8px;
  border-radius: var(--radius-sm);
  color: var(--primary);
  background: var(--bg-panel);
  border: 1px solid var(--line);
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
}

.relation-grid {
  display: grid;
  gap: 12px;
}

.relation-card {
  padding: 16px 18px;
  border-radius: var(--radius-md);
  border: 1px solid var(--line);
  background: color-mix(in srgb, var(--bg-elevated) 80%, transparent 20%);
}

.relation-card__head {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}

.relation-card__head span {
  color: var(--primary);
  font-size: 13px;
  font-weight: 700;
}

.relation-card ul {
  margin: 12px 0 0;
  padding-left: 18px;
  color: var(--muted);
  display: grid;
  gap: 8px;
  line-height: 1.7;
}

@media (max-width: 640px) {
  .horizontal-path {
    grid-template-columns: 1fr;
    justify-items: center;
    gap: 10px;
  }

  .horizontal-connector {
    width: 2px;
    height: 48px;
  }

  .horizontal-connector::after {
    right: auto;
    bottom: -1px;
    border-top: 8px solid var(--line-strong);
    border-left: 6px solid transparent;
    border-right: 6px solid transparent;
    border-bottom: 0;
  }
}
</style>
