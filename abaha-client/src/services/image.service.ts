import { API_ENDPOINTS } from "@/constants/api-endpoints";
import { api } from "@/lib/api-client";
import type { Paginated } from "@/types/api";
import type { ImageCategory, ListImagesParams, UploadedImage } from "@/types/image";

export const imageService = {
  async list(params: ListImagesParams = {}, signal?: AbortSignal): Promise<Paginated<UploadedImage>> {
    const { data, meta } = await api.get<UploadedImage[]>(API_ENDPOINTS.IMAGES.ROOT, { query: { ...params }, signal });
    return {
      items: data,
      meta: meta ?? { page: 1, limit: data.length, total: data.length, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    };
  },

  async upload(files: File[], category: ImageCategory) {
    const form = new FormData();
    form.append("category", category);
    for (const file of files) form.append("images", file);
    const { data, message } = await api.post<UploadedImage[]>(API_ENDPOINTS.IMAGES.ROOT, form);
    return { images: data, message };
  },

  async remove(id: string) {
    await api.delete<null>(API_ENDPOINTS.IMAGES.byId(id));
  },
};
