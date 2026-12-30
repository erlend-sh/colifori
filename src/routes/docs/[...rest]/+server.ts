import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

// The wiki used to live at /docs: old links still land on the same page.
export const GET: RequestHandler = ({ params, url }) => redirect(308, `/wiki${params.rest ? `/${params.rest}` : ''}${url.search}`);
