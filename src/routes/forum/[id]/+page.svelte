<script lang="ts">
	import ForumTopic from '#lib/components/ForumTopic.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<ForumTopic topic={data.topic} under={{ icon: 'discourse', label: data.category.name, href: data.category.url }} />
