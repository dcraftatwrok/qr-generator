import { afterEach, expect, it, vi } from 'vitest';
import { uploadImage } from './client';
import { IMAGE_MAX_BYTES } from '@/domain/image-asset';
afterEach(() => vi.unstubAllGlobals());
it('rejects unsupported and oversized files before network access', async () => {
  const fetch = vi.fn(); vi.stubGlobal('fetch', fetch);
  const signal = new AbortController().signal;
  await expect(uploadImage(new File(['<svg/>'], 'logo.svg'), signal)).rejects.toMatchObject({code:'invalid'});
  await expect(uploadImage(new File([new Uint8Array(IMAGE_MAX_BYTES + 1)], 'cover.png'), signal)).rejects.toMatchObject({code:'invalid'});
  expect(fetch).not.toHaveBeenCalled();
});
it('keeps the upload request private/cancellable, maps errors and validates returned asset references', async () => {
  const file = new File(['image'], 'ปก.png'), signal = new AbortController().signal;
  const asset = {id:'11111111-1111-4111-8111-111111111111',name:'cover.png',size:5};
  const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify(asset))); vi.stubGlobal('fetch', fetch);
  await expect(uploadImage(file, signal)).resolves.toEqual(asset);
  expect(fetch).toHaveBeenCalledWith('/api/library/welcome-assets', expect.objectContaining({method:'POST', credentials:'same-origin', body:file, signal, headers:{'Content-Type':'application/octet-stream','X-File-Name':encodeURIComponent(file.name)}}));
  for (const [code, expected] of [['limit','limit'],['tooLarge','invalid'],['unauthorized','failed']]) {
    fetch.mockResolvedValueOnce(new Response(JSON.stringify({code}), {status:400}));
    await expect(uploadImage(file, signal)).rejects.toMatchObject({code:expected});
  }
  fetch.mockResolvedValueOnce(new Response(JSON.stringify({...asset,id:'../../other-owner'})));
  await expect(uploadImage(file, signal)).rejects.toThrow('invalidImage');
});
