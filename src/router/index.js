import { createRouter, createWebHistory } from 'vue-router'
import AppLayout from '../views/AppLayout.vue'
import ComparePage from '../views/ComparePage.vue'
import HomeDashboard from '../views/HomeDashboard.vue'
import RankListPage from '../views/RankListPage.vue'
import RealtimePage from '../views/RealtimePage.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      component: AppLayout,
      children: [
        {
          path: '',
          name: 'home',
          component: HomeDashboard,
        },
        {
          path: 'home',
          name: 'homePath',
          component: HomeDashboard,
        },
        {
          path: 'realtime',
          name: 'realtime',
          component: RealtimePage,
        },
        {
          path: 'rankList',
          name: 'rankList',
          component: RankListPage,
        },
        {
          path: 'compare',
          name: 'compare',
          component: ComparePage,
        },
      ],
    },
  ],
})

export default router
