<script setup lang="ts">
import WorkbenchView from '@/views/WorkbenchView.vue'
import AdminView from '@/views/AdminView.vue'
import { useAppView } from '@/composables/useAppView'

const { view } = useAppView()
</script>

<template>
  <AdminView v-if="view === 'admin'" />
  <WorkbenchView v-else />
</template>
