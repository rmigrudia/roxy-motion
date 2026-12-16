// Keep the original shaders for comparison, model previews and reduced motion.
const query=new URLSearchParams(location.search);
export const live=query.has('sea')&&!query.has('classic')&&!query.has('v6')&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
// Lighting is independent of animation intensity. Leave legacy shots intact.
export const film=query.has('sea')&&!['classic','v6','v7'].some(key=>query.has(key));
export const transitions=film&&live&&!query.has('v8');
export const bridge=([source])=>transitions?source:'';
export const light=([source])=>film?source:'';
export const response=([source])=>live?source:'';
