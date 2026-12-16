// Keep the original shaders for comparison, model previews and reduced motion.
const query=new URLSearchParams(location.search);
export const live=query.has('sea')&&!query.has('classic')&&!query.has('v6')&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
export const response=([source])=>live?source:'';
