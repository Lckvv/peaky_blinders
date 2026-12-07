export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { ensureTitanPhaseTicker } = await import('./lib/titan-phases');
    ensureTitanPhaseTicker();
  }
}
