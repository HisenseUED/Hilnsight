<script setup lang="ts">
import type { Component } from 'vue'

defineProps<{ title: string; icon: Component; desc: string }>()
</script>

<template>
  <div>
    <div class="admin-page-head">
      <div>
        <h1>{{ title }}</h1>
        <p>{{ desc }}</p>
      </div>
    </div>
    <div class="admin-card stub">
      <component :is="icon" class="stub-icon" :size="48" />
      <b>{{ title }}</b>
      <p>{{ desc }}</p>
    </div>
  </div>
</template>

<style scoped>
.stub {
  padding: 48px 32px;
  text-align: center;
  color: var(--ads-text-3);
}
.stub-icon {
  color: var(--ads-text-3);
  margin-bottom: 16px;
}
.stub b {
  display: block;
  font-size: 16px;
  color: var(--ads-text-2);
}
.stub p {
  margin-top: 8px;
  font-size: 13px;
}
</style>
