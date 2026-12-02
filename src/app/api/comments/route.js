import { prisma } from '../../../../lib/prisma.config';
import { jsonResponse, readBody } from '../../../../lib/apiResponse';
import { getUserFromRequest } from '../../../../lib/serverAuth';

const commentFields = { id: true, content: true, createdAt: true, page: true, user: { select: { username: true } } };

export async function POST(req) {
  try {
    const user = await getUserFromRequest(req);
    if (!user || !user.sub) {
      return jsonResponse({ error: 'Unauthorized' }, 401);
    }

    const { content, page } = await readBody(req);
    if (typeof content !== 'string' || !content.trim() || typeof page !== 'string' || !page.trim()) {
      return jsonResponse({ error: 'Missing content or page' }, 400);
    }

    if (content.length > 10000 || page.length > 200) return jsonResponse({ error: 'Comment or page is too long' }, 400);

    const comment = await prisma.comment.create({
      data: {
        content: content.trim(),
        userId: user.sub,
        page,
      },
      select: commentFields,
    });

    return jsonResponse(comment, 201);
  } catch (error) {
    if (error?.code === 'P2003') return jsonResponse({ error: 'Unauthorized' }, 401);
    console.error(error);
    return jsonResponse({ error: 'Failed to create comment' }, 500);
  }
}

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const page = searchParams.get('page');

    const comments = await prisma.comment.findMany({
      where: page ? { page } : {},
      select: commentFields,
      orderBy: { createdAt: 'desc' },
    });

    return jsonResponse(comments, 200);
  } catch (error) {
    console.error(error);
    return jsonResponse({ error: 'Failed to fetch comments' }, 500);
  }
}