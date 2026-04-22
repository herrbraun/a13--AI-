import { ref } from 'vue';
import { defineStore } from 'pinia';
import { careerService } from '@/services';
import type { AsyncState, JobRecommendation } from '@/types/domain';

export const useMatchStore = defineStore('match', () => {
  const selectedJobId = ref('');
  const recommendations = ref<JobRecommendation[]>([]);
  const state = ref<AsyncState>('idle');
  const errorMessage = ref('');

  async function recommend(profileId: string) {
    state.value = 'loading';
    errorMessage.value = '';
    try {
      recommendations.value = await careerService.getRecommendedJobs(profileId);
      if (!selectedJobId.value && recommendations.value[0]) {
        selectedJobId.value = recommendations.value[0].categoryId;
      }
      state.value = 'success';
      return recommendations.value;
    } catch (error) {
      state.value = 'error';
      errorMessage.value = error instanceof Error ? error.message : '岗位推荐失败';
      throw error;
    }
  }

  function selectJob(categoryId: string) {
    selectedJobId.value = categoryId;
  }

  return {
    selectedJobId,
    recommendations,
    state,
    errorMessage,
    recommend,
    selectJob
  };
});
