import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import AppShell from '@/layouts/AppShell.vue';
import LoginPage from '@/modules/auth/LoginPage.vue';
import RegisterPage from '@/modules/auth/RegisterPage.vue';
import DashboardPage from '@/modules/dashboard/DashboardPage.vue';
import ResumeUploadPage from '@/modules/resume/ResumeUploadPage.vue';
import ProfilePage from '@/modules/profile/ProfilePage.vue';
import ProfileDetailPage from '@/modules/profile/ProfileDetailPage.vue';
import ProfileManualEntryPage from '@/modules/profile/ProfileManualEntryPage.vue';
import JobsPage from '@/modules/jobs/JobsPage.vue';
import JobRoadmapPage from '@/modules/jobs/JobRoadmapPage.vue';
import MatchPage from '@/modules/match/MatchPage.vue';
import ReportPage from '@/modules/report/ReportPage.vue';
import AgentPage from '@/modules/agent/AgentPage.vue';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      redirect: '/dashboard'
    },
    {
      path: '/auth/login',
      name: 'login',
      component: LoginPage,
      meta: { guestOnly: true, transition: 'route-sweep' }
    },
    {
      path: '/auth/register',
      name: 'register',
      component: RegisterPage,
      meta: { guestOnly: true, transition: 'route-sweep' }
    },
    {
      path: '/',
      component: AppShell,
      meta: { requiresAuth: true, transition: 'route-fade' },
      children: [
        { path: 'dashboard', name: 'dashboard', component: DashboardPage, meta: { transition: 'route-glow' } },
        { path: 'resume/upload', name: 'resume-upload', component: ResumeUploadPage, meta: { transition: 'route-rise' } },
        { path: 'profile', name: 'profile', component: ProfilePage, meta: { transition: 'route-rise' } },
        { path: 'profile/manual-entry', name: 'profile-manual-entry', component: ProfileManualEntryPage, meta: { transition: 'route-stack' } },
        { path: 'profile/:profileId', name: 'profile-detail', component: ProfileDetailPage, meta: { transition: 'route-glow' } },
        { path: 'jobs', name: 'jobs', component: JobsPage, meta: { transition: 'route-shift' } },
        { path: 'jobs/:jobId/roadmap', name: 'job-roadmap', component: JobRoadmapPage, meta: { transition: 'route-stack' } },
        { path: 'match', name: 'match', component: MatchPage, meta: { transition: 'route-stack' } },
        { path: 'report', name: 'report', component: ReportPage, meta: { transition: 'route-glow' } },
        { path: 'agent', name: 'agent', component: AgentPage, meta: { transition: 'route-sweep' } }
      ]
    }
  ]
});

router.beforeEach((to) => {
  const authStore = useAuthStore();
  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return { name: 'login' };
  }
  if (to.meta.guestOnly && authStore.isAuthenticated) {
    return { name: 'dashboard' };
  }
  return true;
});

export default router;
