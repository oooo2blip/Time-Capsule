import { createRouter, createWebHashHistory, RouteRecordRaw } from 'vue-router'
import MainLayout from '@/layouts/MainLayout.vue'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: MainLayout,
    redirect: '/capsules',
    children: [
      {
        path: 'capsules',
        name: 'Capsules',
        component: () => import('@/views/CapsulesView.vue'),
        meta: { title: '胶囊库' }
      },
      {
        path: 'create',
        name: 'CreateCapsule',
        component: () => import('@/views/CreateCapsuleView.vue'),
        meta: { title: '创建胶囊' }
      },
      {
        path: 'edit/:id',
        name: 'EditCapsule',
        component: () => import('@/views/EditCapsuleView.vue'),
        meta: { title: '编辑胶囊' }
      },
      {
        path: 'view/:id',
        name: 'ViewCapsule',
        component: () => import('@/views/ViewCapsuleView.vue'),
        meta: { title: '查看胶囊' }
      },
      {
        path: 'archive',
        name: 'Archive',
        component: () => import('@/views/ArchiveView.vue'),
        meta: { title: '回忆廊' }
      },
      {
        path: 'settings',
        name: 'Settings',
        component: () => import('@/views/SettingsView.vue'),
        meta: { title: '设置' }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

router.beforeEach((to, _from, next) => {
  document.title = to.meta.title ? `${to.meta.title} - 时空胶囊` : '时空胶囊'
  next()
})

export default router
