import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { config } from '../apps/server/src/config.ts';
import { createDatabase } from '../apps/server/src/db.ts';
import { hashPassword } from '../apps/server/src/security/passwords.ts';
import { today } from '../apps/server/src/views.ts';
import { identityModule } from '../apps/server/src/modules/identity/public.ts';
import { mediaModule } from '../apps/server/src/modules/media/public.ts';
import { workshopsModule } from '../apps/server/src/modules/workshops/public.ts';
import { catalogModule } from '../apps/server/src/modules/catalog/public.ts';
import { communityModule } from '../apps/server/src/modules/community/public.ts';
import { traceabilityModule } from '../apps/server/src/modules/traceability/public.ts';
import { quotationsModule } from '../apps/server/src/modules/quotations/public.ts';
import type { Actor } from '@vcraft/contracts';

if (process.env.SEED_DEMO !== 'true' || config.NODE_ENV === 'production')
  throw new Error('Chỉ nạp dữ liệu minh họa trên local khi SEED_DEMO=true.');
const illustration = await readFile(new URL('./fixtures/pottery.svg', import.meta.url), 'utf8');
const db = createDatabase(config.DATABASE_URL);
const identity = identityModule(db).business,
  media = mediaModule(db, config.MEDIA_ROOT).business;
const workshops = workshopsModule(db).business,
  catalog = catalogModule(db).business;
const trace = traceabilityModule(db, config.PUBLIC_BASE_URL).business,
  trade = quotationsModule(db).business;
const password = 'VcraftDemo!2026';

async function account(email: string, name: string, role: Actor['role']) {
  let u = await db.user.findUnique({ where: { email } });
  if (!u)
    u = await db.user.create({
      data: {
        email,
        name,
        role,
        passwordHash: await hashPassword(password),
        ...(role === 'ARTISAN' ? { workshop: { create: {} } } : {}),
      },
    });
  if (u.role !== role) throw new Error(`Email demo trùng vai trò khác: ${email}`);
  return (await identity.actor(u.id))!;
}
async function artwork(actor: Actor, clay: string, background: string, variant = 0) {
  // Illustrations authored for the demo; no photographs of real workshops are implied.
  const svg = illustration
    .replaceAll('{{background}}', background)
    .replaceAll('{{clay}}', clay)
    .replaceAll('{{shift}}', String(variant % 2 ? 30 : -30))
    .replaceAll('{{stripe}}', variant % 2 ? '#36636b' : '#9f6b44');
  const buffer = await sharp(Buffer.from(svg)).webp({ quality: 88 }).toBuffer();
  return (await media.upload(actor, [{ buffer } as Express.Multer.File]))[0]!.id;
}
try {
  const categories = await Promise.all(
    ['Cốc & đồ uống', 'Bình & lọ hoa', 'Gốm trang trí'].map((name) =>
      db.category.upsert({ where: { name }, update: {}, create: { name } }),
    ),
  );
  const admin = await account('admin@vcraft.local', 'BQL minh họa', 'ADMIN');
  const buyer = await account('buyer@vcraft.local', 'Khách mua sỉ minh họa', 'BUYER');
  const artisans = [
    await account('moc@vcraft.local', 'Đại diện Mộc (demo)', 'ARTISAN'),
    await account('lam@vcraft.local', 'Đại diện Lam (demo)', 'ARTISAN'),
    await account('pending@vcraft.local', 'Đại diện xưởng mới (demo)', 'ARTISAN'),
  ];
  for (const [index, artisan] of artisans.entries()) {
    let w = await workshops.mine(artisan);
    const workshopName = [
      'Gốm Mộc · Xưởng minh họa',
      'Gốm Lam · Xưởng minh họa',
      'Gốm Đất · Chờ duyệt minh họa',
    ][index]!;
    if (!w.profiles?.length) {
      const photoId = await artwork(
        artisan,
        ['#b47a50', '#4e7377', '#8b8970'][index]!,
        '#ece4d4',
        index,
      );
      await workshops.submit(artisan, {
        name: workshopName,
        representative: artisan.name,
        story:
          'Đây là xưởng hư cấu phục vụ bài tập vCraft, không đại diện một cơ sở thật. Câu chuyện minh họa hành trình chọn đất, tạo hình, tráng men và giữ lửa nghề gốm tại Bát Tràng.',
        address: 'Bát Tràng, Hà Nội · vị trí minh họa, không dùng để tìm đường',
        latitude: 20.9773 + index * 0.002,
        longitude: 105.9133 + index * 0.001,
        phone: '0000000000',
        categoryIds: categories.map((c) => c.id),
        photoIds: [photoId],
        certificateIds: [],
        expectedVersion: w.version,
      });
      w = await workshops.mine(artisan);
    }
    const pendingProfile = w.profiles?.find((p) => p.status === 'PENDING');
    if (
      index < 2 &&
      !w.profile &&
      pendingProfile?.revision === 1 &&
      pendingProfile.payload.name === workshopName
    ) {
      await workshops.review(admin, pendingProfile.id, {
        approved: true,
        reason: 'Duyệt hồ sơ hư cấu để chạy bản minh họa local.',
      });
      await workshops.visit(artisan, {
        visitStatus: index === 0,
        openingHours: '08:00–17:00 · lịch minh họa',
      });
      w = await workshops.mine(artisan);
    }
    if (!w.profile || index >= 2) continue;
    for (let n = 0; n < 3; n++) {
      const name =
        ['Cốc men ngà', 'Bình dáng mộc', 'Gốm men xanh'][n]! +
        (index ? ' · Lam (demo)' : ' · Mộc (demo)');
      let product = await db.product.findFirst({
        where: { workshopId: w.id, name },
        select: { id: true, photoIds: true },
      });
      if (!product) {
        const photoId = await artwork(
          artisan,
          ['#b47a50', '#73877a', '#4e7377'][n]!,
          ['#eee3d1', '#e1e4d7', '#e0e8e5'][n]!,
          n + index,
        );
        product = await catalog.save(artisan, {
          name,
          description:
            'Sản phẩm hư cấu, hình minh họa tự tạo cho bản demo. Mẫu mô tả men thủ công và dáng gốm; giá chỉ dùng để thử quy trình báo giá, không phải giá bán của xưởng thật.',
          categoryId: categories[n]!.id,
          unitPriceVnd: String(65000 + n * 45000),
          photoIds: [photoId],
          isListed: true,
        });
      }
      const batchName = 'Lô trưng bày · ' + name;
      const batch =
        (await db.productionBatch.findFirst({
          where: { productId: product.id, name: batchName },
          select: { id: true },
        })) ??
        (await trace.create(artisan, {
          name: batchName,
          productId: product.id,
          quantity: 120,
          allocationId: null,
        }));
      for (const [step, title] of [
        'Chọn đất & nhào đất',
        'Tạo hình',
        'Tráng men & nung',
        'Hoàn thiện',
      ].entries()) {
        if (await db.productionMilestone.count({ where: { batchId: batch.id, title } })) continue;
        await trace.milestone(artisan, batch.id, {
          title,
          description:
            'Mốc và hình minh họa phục vụ demo truy xuất nguồn gốc; không phải chứng cứ sản xuất thực tế.',
          occurredAt: new Date(Date.now() - (4 - step) * 86400000).toISOString(),
          photoIds: [product.photoIds[0]!],
        });
      }
    }
  }
  const title = 'Minh họa · 3.000 cốc cho sự kiện';
  const deadline = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  let request = await db.quoteRequest.findFirst({ where: { buyerId: buyer.id, title } });
  if (!request) {
    const r = await trade.save(buyer, {
      title,
      specification:
        'Cốc men ngà dung tích 300 ml, đóng gói từng chiếc. Yêu cầu hư cấu để thử chọn nhiều xưởng và chia số lượng.',
      categoryId: categories[0]!.id,
      quantity: 3000,
      unit: 'chiếc',
      deliveryDeadline: deadline,
      photoIds: [],
    });
    request = await db.quoteRequest.findUniqueOrThrow({ where: { id: r.id } });
  }
  if (
    ['DRAFT', 'SENT', 'BIDDING'].includes(request.status) &&
    request.deliveryDeadline >= today()
  ) {
    if (request.status === 'DRAFT') await trade.send(buyer, request.id);
    for (const [i, artisan] of artisans.slice(0, 2).entries()) {
      if (
        (await db.bid.count({
          where: { requestId: request.id, workshopId: artisan.workshopId! },
        })) ||
        !(await db.quoteInvitation.count({
          where: { requestId: request.id, workshopId: artisan.workshopId! },
        }))
      )
        continue;
      await trade.bid(artisan, request.id, {
        unitPriceVnd: String(60000 + i * 2000),
        offeredQuantity: 2000,
        promisedDate: request.deliveryDeadline,
        note: 'Báo giá minh họa, chưa có giao dịch thật.',
        expectedRevisionId: null,
      });
    }
  }
  if (!(await db.news.count({ where: { title: 'Chào mừng đến triển lãm số vCraft (demo)' } }))) {
    const photoId = await artwork(admin, '#b47a50', '#e8decd');
    await communityModule(db).business.save(admin, {
      title: 'Chào mừng đến triển lãm số vCraft (demo)',
      content:
        'Bản minh họa bài tập cho làng gốm Bát Tràng. Tất cả xưởng, người đại diện, hình ảnh, giá và lịch đón khách trong dữ liệu mẫu đều là hư cấu. Hãy thử xem bản đồ, nhật ký lô và quy trình báo giá với ba vai trò.',
      photoIds: [photoId],
      isPublished: true,
    });
  }
  console.log(
    `Đã nạp dữ liệu demo. Tài khoản: admin / buyer / moc / lam / pending @vcraft.local. Mật khẩu local: ${password}`,
  );
} finally {
  await db.$disconnect();
}
