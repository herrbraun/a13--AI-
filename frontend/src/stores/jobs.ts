import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { careerService } from '@/services';
import type { AsyncState, JobGraph, JobPosting, JobProfile, JobSummary } from '@/types/domain';

export const useJobsStore = defineStore('jobs', () => {
  const list = ref<JobSummary[]>([]);
  const total = ref(0);
  const page = ref(1);
  const limit = ref(20);
  const keyword = ref('');
  const state = ref<AsyncState>('idle');

  const currentCategoryId = ref('');
  const profile = ref<JobProfile | null>(null);
  const graph = ref<JobGraph | null>(null);
  const postings = ref<JobPosting[]>([]);
  const postingsTotal = ref(0);
  const postingsPage = ref(1);
  const postingsLimit = ref(5);
  const profileState = ref<AsyncState>('idle');
  const graphState = ref<AsyncState>('idle');
  const postingsState = ref<AsyncState>('idle');

  const currentCategory = computed(() => list.value.find((item) => item.id === currentCategoryId.value) ?? null);

  async function fetchJobs() {
    state.value = 'loading';
    const result = await careerService.getJobs({
      keyword: keyword.value,
      page: page.value,
      limit: limit.value
    });
    list.value = result.list;
    total.value = result.total;
    page.value = result.page;
    limit.value = result.limit;
    state.value = 'success';
  }

  async function fetchJobProfile(categoryId: string) {
    profileState.value = 'loading';
    profile.value = await careerService.getJobProfile(categoryId);
    profileState.value = 'success';
    return profile.value;
  }

  async function fetchJobGraph(categoryId: string) {
    graphState.value = 'loading';
    graph.value = await careerService.getJobGraph(categoryId);
    graphState.value = 'success';
    return graph.value;
  }

  async function fetchJobPostings(categoryId: string) {
    postingsState.value = 'loading';
    const result = await careerService.getJobPostings({
      categoryId,
      page: postingsPage.value,
      limit: postingsLimit.value
    });
    postings.value = result.list;
    postingsTotal.value = result.total;
    postingsPage.value = result.page;
    postingsLimit.value = result.limit;
    postingsState.value = 'success';
    return postings.value;
  }

  async function fetchJobDashboard(categoryId: string) {
    currentCategoryId.value = categoryId;
    await Promise.all([
      fetchJobProfile(categoryId),
      fetchJobGraph(categoryId),
      fetchJobPostings(categoryId)
    ]);
  }

  function resetJobDashboard() {
    profile.value = null;
    graph.value = null;
    postings.value = [];
    postingsTotal.value = 0;
    postingsPage.value = 1;
    profileState.value = 'idle';
    graphState.value = 'idle';
    postingsState.value = 'idle';
  }

  return {
    list,
    total,
    page,
    limit,
    keyword,
    state,
    currentCategoryId,
    currentCategory,
    profile,
    graph,
    postings,
    postingsTotal,
    postingsPage,
    postingsLimit,
    profileState,
    graphState,
    postingsState,
    fetchJobs,
    fetchJobProfile,
    fetchJobGraph,
    fetchJobPostings,
    fetchJobDashboard,
    resetJobDashboard
  };
});
