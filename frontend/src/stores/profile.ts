import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { careerService } from '@/services';
import type { AsyncState, ManualProfileEntry, ProfileHistoryItem, StudentProfileDetail } from '@/types/domain';

function cloneProfileDetail(profile: StudentProfileDetail) {
  return {
    ...profile,
    radarScores: { ...profile.radarScores }
  } satisfies StudentProfileDetail;
}

export const useProfileStore = defineStore('profile', () => {
  const history = ref<ProfileHistoryItem[]>([]);
  const historyState = ref<AsyncState>('idle');
  const historyErrorMessage = ref('');
  const historyPage = ref(1);
  const historyLimit = ref(10);
  const historyTotal = ref(0);
  const detail = ref<StudentProfileDetail | null>(null);
  const detailState = ref<AsyncState>('idle');
  const detailErrorMessage = ref('');
  const selectedProfileId = ref('');
  const generationState = ref<AsyncState>('idle');
  const generationErrorMessage = ref('');

  const hasHistory = computed(() => history.value.length > 0);

  async function fetchHistory(page = historyPage.value, limit = historyLimit.value) {
    historyState.value = 'loading';
    historyErrorMessage.value = '';
    try {
      const result = await careerService.getProfileHistory({ page, limit });
      history.value = result.list.map((item) => ({ ...item }));
      historyPage.value = result.page;
      historyLimit.value = result.limit;
      historyTotal.value = result.total;
      historyState.value = 'success';
      return history.value;
    } catch (error) {
      historyState.value = 'error';
      historyErrorMessage.value = error instanceof Error ? error.message : '获取历史画像失败';
      throw error;
    }
  }

  async function fetchProfileDetail(profileId: string) {
    detailState.value = 'loading';
    detailErrorMessage.value = '';
    selectedProfileId.value = profileId;
    try {
      const result = await careerService.getProfileDetail(profileId);
      detail.value = cloneProfileDetail(result);
      detailState.value = 'success';
      return detail.value;
    } catch (error) {
      detailState.value = 'error';
      detailErrorMessage.value = error instanceof Error ? error.message : '获取画像详情失败';
      throw error;
    }
  }

  async function createManualEntry(payload: ManualProfileEntry) {
    generationState.value = 'loading';
    generationErrorMessage.value = '';
    try {
      const result = await careerService.createManualProfile(payload);
      generationState.value = 'success';
      await fetchHistory(1, historyLimit.value);
      return result;
    } catch (error) {
      generationState.value = 'error';
      generationErrorMessage.value = error instanceof Error ? error.message : '手动录入失败';
      throw error;
    }
  }

  async function createProfileFromResume(file: File) {
    generationState.value = 'loading';
    generationErrorMessage.value = '';
    try {
      const result = await careerService.createResumeProfile(file);
      generationState.value = 'success';
      await fetchHistory(1, historyLimit.value);
      return result;
    } catch (error) {
      generationState.value = 'error';
      generationErrorMessage.value = error instanceof Error ? error.message : '简历解析失败';
      throw error;
    }
  }

  async function deleteProfile(profileId: string) {
    historyState.value = 'loading';
    historyErrorMessage.value = '';
    try {
      await careerService.deleteProfile(profileId);
      history.value = history.value.filter((item) => item.profileId !== profileId);
      historyTotal.value = Math.max(0, historyTotal.value - 1);
      if (selectedProfileId.value === profileId) {
        clearDetail();
      }
      const nextPage = history.value.length || historyPage.value === 1 ? historyPage.value : historyPage.value - 1;
      await fetchHistory(nextPage, historyLimit.value);
      historyState.value = 'success';
    } catch (error) {
      historyState.value = 'error';
      historyErrorMessage.value = error instanceof Error ? error.message : '鍒犻櫎鐢诲儚澶辫触';
      throw error;
    }
  }

  function clearDetail() {
    detail.value = null;
    detailState.value = 'idle';
    detailErrorMessage.value = '';
    selectedProfileId.value = '';
  }

  return {
    history,
    historyState,
    historyErrorMessage,
    historyPage,
    historyLimit,
    historyTotal,
    hasHistory,
    detail,
    detailState,
    detailErrorMessage,
    selectedProfileId,
    generationState,
    generationErrorMessage,
    fetchHistory,
    fetchProfileDetail,
    createManualEntry,
    createProfileFromResume,
    deleteProfile,
    clearDetail
  };
});
