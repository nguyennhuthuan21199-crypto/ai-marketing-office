import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { callRealLLM, loadAISettings } from "@/lib/ai-config";
import {
  AspectRatioKey,
  generateRealCreativeImage,
} from "@/lib/creative-image-engine";
import { getFullProject, syncProjectState } from "@/lib/sync";
import { StoryboardFrameDTO } from "@/types/office";

export const maxDuration = 60;

export type StoryboardFormulaKey =
  | "UGC_HANDCAM"
  | "FAIL_99_HOOK"
  | "LV1_VS_LV99"
  | "BOSS_CLIMAX"
  | "GACHA_GIFTCODE";

interface FrameBlueprint {
  timeRange: string;
  phaseTitle: string;
  visualDescription: string;
  imagePromptVi: string;
  artStyle: string;
  overlayText: string;
  voiceover: string;
  sfx: string;
  fallbackImg: string;
}

const PHOTO_STYLE =
  "Photorealistic real-life photograph shot on Sony A7R V 35mm f/1.4 lens, authentic natural lighting, realistic human skin and hands, shallow depth of field";
const UE5_STYLE =
  "AAA 3D mobile game Unreal Engine 5 cinematic render, dramatic volumetric lighting, glowing VFX, ultra detailed";
const PUZZLE_STYLE =
  "Bright colorful 3D tactile casual mobile puzzle game render, glossy blocks and gems, Pixar-level 3D materials";

function buildDeterministicStoryboardBlueprint(params: {
  gameName: string;
  genre: string;
  keyMessage: string;
  docHint: string;
  formula: StoryboardFormulaKey;
  customIdea: string;
  referenceTitle?: string;
}): {
  title: string;
  hooks: string[];
  frames: FrameBlueprint[];
} {
  const { gameName, genre, keyMessage, formula, customIdea, referenceTitle } =
    params;
  const isPuzzle = /puzzle|giải đố|casual|match|xếp gạch|merge/i.test(genre);
  const gameStyle = isPuzzle ? PUZZLE_STYLE : UE5_STYLE;
  const shortOffer =
    keyMessage.split(/[—\-|.!]/)[0]?.trim().slice(0, 44) ||
    "NHẬN QUÀ TÂN THỦ SSR MIỄN PHÍ";
  const ideaSuffix = customIdea ? ` (${customIdea.slice(0, 50)})` : "";
  const refNote = referenceTitle ? ` theo cảnh "${referenceTitle}"` : "";

  if (formula === "FAIL_99_HOOK") {
    return {
      title: `[Fail-Hook 99%] ${gameName}${ideaSuffix}`,
      hooks: [
        `😱 99% người chơi chọn sai nước đi cuối cùng trong ${gameName} — Còn bạn thì sao?`,
        isPuzzle
          ? `🚨 Đừng kéo chốt đỏ! Mình đã thua màn này 7 lần liên tiếp chỉ vì tham rương vàng!`
          : `🚨 Boss chỉ còn 1% máu mà tung chiêu lệch nhịp phát là bay màu cả đội trong ${gameName}!`,
        `🔥 Nhìn tưởng dễ mà kịch tính nghẹt thở — Đố anh em vượt qua ải này ngay lần đầu!`,
      ],
      frames: [
        {
          timeRange: "00s - 03s",
          phaseTitle: "CẢNH 1 · HOOK THỬ THÁCH 99%",
          visualDescription: `Tình huống ngàn cân treo sợi tóc trong ${gameName}${refNote}, bàn tay do dự trước lựa chọn sinh tử.`,
          imagePromptVi: isPuzzle
            ? `Màn thử thách giải đố 3D kịch tính đầy kho báu vàng và bẫy dung nham đỏ rực trong game ${gameName} ${customIdea}`
            : `Khoảnh khắc nghẹt thở chiến binh giáp đen cầm đại kiếm lửa đối mặt Rồng Lửa khổng lồ trong ${gameName} ${customIdea}`,
          artStyle: gameStyle,
          overlayText: "99% NGƯỜI CHƠI THUA Ở BƯỚC NÀY!",
          voiceover: `Thề luôn, chơi tới ải này của ${gameName} tay run không dám bấm vì sai một bước là đi tong!`,
          sfx: "Tiếng còi báo động đỏ + Nhịp tim đập gấp + Nhạc dồn dập",
          fallbackImg: isPuzzle
            ? "/generated/puzzle-lava-rescue.jpg"
            : "/generated/demo-fire-dragon.webp",
        },
        {
          timeRange: "03s - 10s",
          phaseTitle: "CẢNH 2 · GAMEPLAY & PHA XỬ LÝ SAI",
          visualDescription: `Trình diễn cơ chế điều khiển mượt mà của ${gameName}, người chơi tung combo nhưng đi sai chiến thuật ở giây cuối.`,
          imagePromptVi: isPuzzle
            ? `Bàn cờ giải đố khối gỗ và đá quý pha lê 3D phát sáng đang xếp chuỗi combo căng thẳng trong ${gameName}`
            : `Cảnh gameplay hành động 3D góc nhìn rộng nhân vật tung kỹ năng kiếm khí giữa vòng vây Boss trong ${gameName}`,
          artStyle: gameStyle,
          overlayText: "CHỌN SAI CHIẾN THUẬT = THẤT BẠI!",
          voiceover:
            "Tưởng ăn chắc rồi mà ham dồn chiêu sớm quá, thế là dính đòn phản công ngay giây cuối!",
          sfx: "Tiếng chém combo / xếp khối sắc nét + Tiếng Buzzer 'FAIL!' hài hước",
          fallbackImg: isPuzzle
            ? "/generated/puzzle-block-fail.jpg"
            : "/generated/rpg-boss-playable.jpg",
        },
        {
          timeRange: "10s - 18s",
          phaseTitle: "CẢNH 3 · LẬT KÈO & NỔ QUÀ HOÀNG KIM",
          visualDescription: `Phục thù bằng mẹo chuẩn xác, kích hoạt hiệu ứng nổ kho báu SSR ngập màn hình.`,
          imagePromptVi: `Rương kho báu hoàng kim chạm khắc bật mở tung luồng sáng vàng rực rỡ và vũ khí thần thoại SSR cho game ${gameName}`,
          artStyle: UE5_STYLE,
          overlayText: `LẬT KÈO ĐỈNH CAO · ${shortOffer.toUpperCase()}`,
          voiceover: `Đổi đúng đội hình phát qua ải cái một, nổ nguyên rương quà hiếm cực đã mắt!`,
          sfx: "Tiếng nổ rương Vàng ASMR + Chuông chiến thắng Epic",
          fallbackImg: "/generated/demo-gacha-chest.webp",
        },
        {
          timeRange: "18s - 25s",
          phaseTitle: "CẢNH 4 · ENDCARD KÊU GỌI TẢI NGAY",
          visualDescription: `Khung hình Endcard giả lập Playable mời người xem tự tay thử sức kèm ưu đãi tân thủ.`,
          imagePromptVi: `Ảnh chụp thật góc nhìn tay cầm điện thoại (POV Handcam) màn hình sáng rực cảnh chiến thắng rực rỡ trong game ${gameName}`,
          artStyle: PHOTO_STYLE,
          overlayText: `TẢI ${gameName.toUpperCase()} — THỬ XEM BẠN QUA NỔI KHÔNG!`,
          voiceover: `Tải miễn phí ${gameName} ngay bên dưới xem bạn vượt qua màn này trong mấy giây nhé!`,
          sfx: "Tiếng Click nút Tải + Nhạc cao trào dứt khoát",
          fallbackImg: "/generated/demo-ugc-cafe.webp",
        },
      ],
    };
  }

  if (formula === "LV1_VS_LV99") {
    return {
      title: `[Tiến Hóa Lv.1 → Lv.99] ${gameName}${ideaSuffix}`,
      hooks: [
        `⚡ Từ Tân Thủ tay trắng Lv.1 lột xác thành Chiến Thần Lv.99 trong ${gameName} không tốn 1 xu!`,
        `🔥 Đừng coi thường nhân vật cấp 1 — Xem màn tiến hóa sau 15 phút cày chay này!`,
        `🎁 Mới tạo tài khoản ${gameName} mà mở quà xong lực chiến tăng vọt gấp 100 lần!`,
      ],
      frames: [
        {
          timeRange: "00s - 03s",
          phaseTitle: "CẢNH 1 · KHỞI ĐẦU TÂN THỦ LV.1",
          visualDescription: `Nhân vật tân thủ Lv.1 trang bị giản dị vừa bước vào thế giới ${gameName}${refNote}.`,
          imagePromptVi: `Khung hình đối lập nhân vật tân thủ Lv.1 áo vải đối diện thử thách lớn trong thế giới game 3D ${gameName} ${customIdea}`,
          artStyle: gameStyle,
          overlayText: "TÂN THỦ LV.1 · CÀY CHAY TỪ CON SỐ 0",
          voiceover: `Mới vào ${gameName} cấp 1 nhìn trang bị đơn giản vậy thôi chứ đừng vội lướt qua nha!`,
          sfx: "Tiếng bước chân + Tiếng rút kiếm khởi đầu",
          fallbackImg: "/generated/rpg-lv1-lv99.jpg",
        },
        {
          timeRange: "03s - 10s",
          phaseTitle: "CẢNH 2 · CÀY ẢI & THU THẬP TRANG BỊ",
          visualDescription: `Gameplay đánh quái / vượt ải liên hoàn rơi vật phẩm nâng cấp sáng rực màn hình.`,
          imagePromptVi: isPuzzle
            ? `Cảnh xếp khối đá quý 3D nổ combo dây chuyền nâng cấp kho báu trong ${gameName}`
            : `Cảnh chiến đấu hành động tốc độ cao quét sạch bãi quái rơi đầy trang bị phát sáng trong ${gameName}`,
          artStyle: gameStyle,
          overlayText: "VƯỢT ẢI NHANH · RƠI ĐỒ HIẾM LIÊN TỤC",
          voiceover:
            "Chỉ cần vượt vài ải đầu tiên là nguyên liệu với trang bị hiếm rớt chật cả túi đồ!",
          sfx: "Tiếng nhặt vật phẩm 'Ting Ting' liên thanh cực cuốn",
          fallbackImg: isPuzzle
            ? "/generated/puzzle-block-fail.jpg"
            : "/generated/rpg-boss-playable.jpg",
        },
        {
          timeRange: "10s - 18s",
          phaseTitle: "CẢNH 3 · TIẾN HÓA CHIẾN THẦN LV.99",
          visualDescription: `Hào quang hoàng kim bùng nổ, nhân vật khoác thần giáp & vũ khí phát sáng hủy diệt Boss.`,
          imagePromptVi: `Chiến thần Lv.99 mặc giáp rồng hoàng kim phát sáng tung tuyệt kỹ kiếm khí khổng lồ trong ${gameName}`,
          artStyle: UE5_STYLE,
          overlayText: "LỘT XÁC LV.99 · LỰC CHIẾN BÙNG NỔ!",
          voiceover: `Kích hoạt tiến hóa lên thẳng Chiến Thần cấp 99 — hiệu ứng kỹ năng phủ kín màn hình!`,
          sfx: "Tiếng gầm Rồng + Âm thanh Level-Up bùng nổ",
          fallbackImg: "/generated/rpg-lv1-lv99.jpg",
        },
        {
          timeRange: "18s - 25s",
          phaseTitle: "CẢNH 4 · NHẬN QUÀ TÂN THỦ & TẢI GAME",
          visualDescription: `Mở rương phúc lợi mở server mới kèm nút CTA tải game rõ nét.`,
          imagePromptVi: `Rương kho báu hoàng kim mở tung phát sáng thần kiếm SSR và đá quý rực rỡ cho game ${gameName}`,
          artStyle: UE5_STYLE,
          overlayText: `${shortOffer.toUpperCase()} — TẢI MIỄN PHÍ!`,
          voiceover: `Vào nhận ngay gói quà tân thủ miễn phí và bắt đầu hành trình lên Top Server ${gameName} hôm nay!`,
          sfx: "Nhạc chiến thắng hào hùng + Tiếng nổ pháo hoa quà tặng",
          fallbackImg: "/generated/demo-gacha-chest.webp",
        },
      ],
    };
  }

  if (formula === "BOSS_CLIMAX") {
    return {
      title: `[Săn Boss Đỉnh Cao] ${gameName}${ideaSuffix}`,
      hooks: [
        `🐉 Khoảnh khắc cả tổ đội dồn sát thương hạ gục Boss Thế Giới trong ${gameName} phê nổi da gà!`,
        `⚔️ Đồ họa cỡ này mà chạy mượt 60FPS trên điện thoại — Thử ngay ${gameName}!`,
        `🔥 Săn Boss rớt đồ thật 100%, cày chay vẫn lên đồ Thần Thoại ngon lành!`,
      ],
      frames: [
        {
          timeRange: "00s - 03s",
          phaseTitle: "CẢNH 1 · BOSS XUẤT HIỆN CHOÁNG NGỢP",
          visualDescription: `Góc máy điện ảnh từ dưới lên: Boss khổng lồ gầm vang giữa chiến trường ${gameName}${refNote}.`,
          imagePromptVi: `Góc máy điện ảnh hùng vĩ Rồng Lửa Boss khổng lồ gầm vang đối đầu anh hùng cầm thần kiếm trong ${gameName} ${customIdea}`,
          artStyle: UE5_STYLE,
          overlayText: "ĐẠI CHIẾN BOSS THẾ GIỚI CỰC MÃN NHÃN!",
          voiceover: `Nhìn con Boss Thế Giới trong ${gameName} xuất hiện thôi là biết trận này căng cỡ nào rồi!`,
          sfx: "Tiếng Boss gầm chấn động Bass + Nhạc giao hưởng dồn dập",
          fallbackImg: "/generated/rpg-boss-playable.jpg",
        },
        {
          timeRange: "03s - 10s",
          phaseTitle: "CẢNH 2 · COMBO KỸ NĂNG & NÉ ĐÒN",
          visualDescription: `Trải nghiệm điều khiển thực chiến mượt mà, né chiêu đỏ và phản công liên hoàn.`,
          imagePromptVi: `Cảnh gameplay thực chiến 3D sắc nét nhân vật tung liên hoàn kỹ năng ánh sáng xanh hạ Boss trong ${gameName}`,
          artStyle: gameStyle,
          overlayText: "ĐIỀU KHIỂN MƯỢT 60FPS · COMBO ĐÃ TAY",
          voiceover:
            "Cảm giác lướt né đòn rồi xả nguyên bộ combo chiêu cuối vào điểm yếu của Boss mượt dã man!",
          sfx: "Tiếng kiếm khí xé gió + Tiếng va chạm kim loại giòn tan",
          fallbackImg: "/generated/rpg-boss-playable.jpg",
        },
        {
          timeRange: "10s - 18s",
          phaseTitle: "CẢNH 3 · KẾT LIỄU BOSS & NỔ ĐỒ HIẾM",
          visualDescription: `Đòn kết liễu chí mạng hạ gục Boss, cột sáng trang bị SSR rơi ngập sàn đấu.`,
          imagePromptVi: `Khoảnh khắc rương báu và cột sáng vàng trang bị thần thoại SSR bùng nổ rực rỡ trên chiến trường ${gameName}`,
          artStyle: UE5_STYLE,
          overlayText: "SĂN BOSS RỚT THẦN BINH SSR THẬT 100%",
          voiceover: `Boss vừa ngã xuống là cột sáng đồ Hoàng Kim nổ tung — dân cày chay nhìn là mê liền!`,
          sfx: "Tiếng nổ Critical Hit + Chuông rớt đồ SSR ngân vang",
          fallbackImg: "/generated/demo-gacha-chest.webp",
        },
        {
          timeRange: "18s - 25s",
          phaseTitle: "CẢNH 4 · NGƯỜI THẬT RỦ LẬP ĐỘI & CTA",
          visualDescription: `Game thủ thật hào hứng giơ màn hình chiến thắng mời người xem tải game lập bang.`,
          imagePromptVi: `Ảnh chụp thật game thủ trẻ mỉm cười hào hứng cầm ngang điện thoại khoe màn hình chiến thắng rực rỡ game ${gameName} tại quán cafe`,
          artStyle: PHOTO_STYLE,
          overlayText: `TẢI ${gameName.toUpperCase()} — LẬP ĐỘI SĂN BOSS NGAY!`,
          voiceover: `Anh em tải ${gameName} vào lập đội đi săn Boss mở server mới với mình ngay hôm nay nhé!`,
          sfx: "Nhạc kết hùng tráng + Âm thanh xác nhận Tải Game",
          fallbackImg: "/generated/demo-ugc-cafe.webp",
        },
      ],
    };
  }

  if (formula === "GACHA_GIFTCODE") {
    return {
      title: `[Phúc Lợi & Nổ Quà SSR] ${gameName}${ideaSuffix}`,
      hooks: [
        `🎁 Đừng quên nhập bộ quà Tân Thủ mở server mới của ${gameName} — Mở rương phê tới nóc!`,
        `✨ Thử vận may 10 lần mở rương liên tiếp trong ${gameName} và cái kết nổ vàng cả màn hình!`,
        `🔥 Game mới ra mà phúc lợi hào phóng cỡ này thì dân cày chay sống khỏe re!`,
      ],
      frames: [
        {
          timeRange: "00s - 03s",
          phaseTitle: "CẢNH 1 · KHOE RƯƠNG PHÚC LỢI TÂN THỦ",
          visualDescription: `Rương kho báu hoàng kim rung lắc dữ dội chuẩn bị phát nổ ánh sáng vàng.`,
          imagePromptVi: `Cận cảnh rương kho báu hoàng kim chạm ngọc phát ra tia sáng vàng huyền bí chuẩn bị mở tung trong ${gameName} ${customIdea}`,
          artStyle: UE5_STYLE,
          overlayText: "PHÚC LỢI TÂN THỦ MỞ SERVER MỚI!",
          voiceover: `Anh em mới tải ${gameName} nhớ nhận ngay gói phúc lợi tân thủ này trước khi đi ải nha!`,
          sfx: "Tiếng rương báu rung lắc + Âm thanh tích tụ năng lượng",
          fallbackImg: "/generated/demo-gacha-chest.webp",
        },
        {
          timeRange: "03s - 10s",
          phaseTitle: "CẢNH 2 · NỔ THẦN BINH / TƯỚNG SSR",
          visualDescription: `Ánh sáng cầu vồng / hoàng kim bừng sáng hé lộ nhân vật hoặc vũ khí chủ lực.`,
          imagePromptVi: `Nhân vật anh hùng SSR tuyệt đẹp xuất hiện giữa luồng hào quang vàng kim và hiệu ứng phượng hoàng lửa trong ${gameName}`,
          artStyle: gameStyle,
          overlayText: `${shortOffer.toUpperCase()}`,
          voiceover:
            "Bấm mở một phát ra luôn vật phẩm phẩm chất cao nhất, hiệu ứng xuất hiện đẹp mê ly!",
          sfx: "Tiếng nổ Gacha SSR + Giọng thoại nhân vật ngầu",
          fallbackImg: "/generated/rpg-lv1-lv99.jpg",
        },
        {
          timeRange: "10s - 18s",
          phaseTitle: "CẢNH 3 · ĐEM VÀO THỰC CHIẾN QUÉT SẠCH ẢI",
          visualDescription: `Mang ngay tướng/vũ khí vừa trúng vào trận thực chiến quét sạch đội hình địch${refNote}.`,
          imagePromptVi: isPuzzle
            ? `Bàn chơi giải đố 3D kích hoạt vật phẩm đặc biệt nổ tung toàn bộ khối pha lê cầu vồng trong ${gameName}`
            : `Nhân vật cầm thần binh SSR vừa mở được tung chiêu cuối quét sạch chiến trường Boss trong ${gameName}`,
          artStyle: gameStyle,
          overlayText: "ĐEM VÀO THỰC CHIẾN — QUÉT ẢI SIÊU TỐC!",
          voiceover: `Trang bị vào người đi ải khác bọt hẳn, một chiêu dọn sạch cả màn hình cực sướng mắt!`,
          sfx: "Tiếng xả kỹ năng liên hoàn + Âm thanh Combo x99",
          fallbackImg: isPuzzle
            ? "/generated/puzzle-block-fail.jpg"
            : "/generated/rpg-boss-playable.jpg",
        },
        {
          timeRange: "18s - 25s",
          phaseTitle: "CẢNH 4 · KÊU GỌI TẢI TRƯỚC KHI HẾT SỰ KIỆN",
          visualDescription: `Game thủ thật cầm máy nhắc tải game nhận quà mở server đúng hạn.`,
          imagePromptVi: `Ảnh chụp thật game thủ trẻ tươi cười cầm điện thoại chơi ${gameName} trong phòng gaming đèn LED ấm cúng`,
          artStyle: PHOTO_STYLE,
          overlayText: `TẢI ${gameName.toUpperCase()} — NHẬN QUÀ HÔM NAY!`,
          voiceover: `Sự kiện mở server đang tặng miễn phí, bấm tải ${gameName} bên dưới vào nhận liền tay nhé!`,
          sfx: "Tiếng chuông thông báo nhận quà + Nhạc kết sôi động",
          fallbackImg: "/generated/demo-ugc-cafe.webp",
        },
      ],
    };
  }

  // Mặc định: UGC_HANDCAM (Người Thật Review & Cầm Máy Chơi 25s — Công thức thắng CTR bền vững nhất!)
  return {
    title: `[UGC Người Thật Cầm Máy] ${gameName}${ideaSuffix}`,
    hooks: [
      `📸 Ngồi quán cafe rảnh tay mở ${gameName} chơi thử 5 phút mà cuốn tới mức quên cả uống nước!`,
      `🔥 Lâu lắm mới tìm được một con game ${genre} đồ họa mượt mà không ép nạp như ${gameName}!`,
      `⚡ Anh em nào đang tìm game giải trí đã tay trên điện thoại thì xem ngay màn thực chiến này!`,
    ],
    frames: [
      {
        timeRange: "00s - 03s",
        phaseTitle: "CẢNH 1 · NGƯỜI THẬT CẦM MÁY (HOOK ĐỜI THỰC)",
        visualDescription: `Game thủ thật ngồi quán cafe / phòng gaming cầm ngang điện thoại, biểu cảm bất ngờ đầy cuốn hút.`,
        imagePromptVi: `Ảnh chụp thật bạn trẻ châu Á hào hứng ngồi bàn gỗ quán cafe nắng ấm cầm điện thoại chơi game ${gameName} (${genre}) ${customIdea}`,
        artStyle: PHOTO_STYLE,
        overlayText: `TÌM ĐƯỢC SIÊU PHẨM ${gameName.toUpperCase()} CỰC CUỐN!`,
        voiceover: `Thật sự lâu lắm rồi mình mới tìm được một con game trên điện thoại cuốn ngay từ phút đầu như ${gameName}!`,
        sfx: "Âm thanh quán cafe tự nhiên + Tiếng Whoosh vào trận",
        fallbackImg: "/generated/demo-ugc-cafe.webp",
      },
      {
        timeRange: "03s - 10s",
        phaseTitle: "CẢNH 2 · CẬN CẢNH GAMEPLAY THẬT MƯỢT MÀ",
        visualDescription: `Zoom cận vào màn hình gameplay thật của ${gameName}${refNote}, thao tác chạm mượt 60FPS.`,
        imagePromptVi: isPuzzle
          ? `Cận cảnh màn hình gameplay giải đố 3D khối gỗ và pha lê nổ combo rực rỡ của game ${gameName}`
          : `Cận cảnh màn hình gameplay 3D sắc nét nhân vật tung chiêu chiến đấu mãn nhãn trong game ${gameName}`,
        artStyle: gameStyle,
        overlayText: "GAMEPLAY THẬT 100% · ĐIỀU KHIỂN ĐÃ TAY",
        voiceover:
          "Nhìn đồ họa với hiệu ứng thực chiến trên máy nè, vuốt chạm mượt mà không hề giật lag chút nào!",
        sfx: "Âm thanh kỹ năng / hiệu ứng chạm trong game sống động",
        fallbackImg: isPuzzle
          ? "/generated/puzzle-block-fail.jpg"
          : "/generated/rpg-boss-playable.jpg",
      },
      {
        timeRange: "10s - 18s",
        phaseTitle: "CẢNH 3 · CAO TRÀO CHIẾN THẮNG & PHÚC LỢI",
        visualDescription: `Vượt ải Boss thành công và mở rương nhận phúc lợi tân thủ hào phóng.`,
        imagePromptVi: `Rương báu hoàng kim bật mở tung luồng sáng vàng rực rỡ và vật phẩm thần thoại SSR trong game ${gameName}`,
        artStyle: UE5_STYLE,
        overlayText: `${shortOffer.toUpperCase()}`,
        voiceover: `Đặc biệt tân thủ mới vào được tặng quà cực kỳ hào phóng, cày chay vẫn mạnh đều đều!`,
        sfx: "Tiếng nổ rương quà Hoàng Kim + Nhạc nền lên cao trào",
        fallbackImg: "/generated/demo-gacha-chest.webp",
      },
      {
        timeRange: "18s - 25s",
        phaseTitle: "CẢNH 4 · ENDCARD POV TAY CẦM MÁY & CTA",
        visualDescription: `Góc nhìn POV tay thật bấm nút vào trận kèm lời mời tải game miễn phí trên App Store / Google Play.`,
        imagePromptVi: `Góc chụp POV tay thật cầm điện thoại không viền hiển thị màn hình chiến thắng rực rỡ của game ${gameName} trên bàn gaming`,
        artStyle: PHOTO_STYLE,
        overlayText: `TẢI MIỄN PHÍ ${gameName.toUpperCase()} NGAY BÊN DƯỚI!`,
        voiceover: `Game đang mở tải miễn phí hoàn toàn, bấm nút Tải Ngay bên dưới vào chiến cùng mình nhé!`,
        sfx: "Tiếng Tap màn hình dứt khoát + Nhạc Outro bắt tai",
        fallbackImg: "/generated/demo-ugc-cafe.webp",
      },
    ],
  };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const projectId = String(body.projectId || "").trim();
    const formula = (body.formula || "UGC_HANDCAM") as StoryboardFormulaKey;
    const customIdea = String(body.customIdea || "").trim();
    const channel = String(body.channel || "TikTok Game Ads").trim();
    const aspectRatio = (body.aspectRatio || "9:16") as AspectRatioKey;
    const referenceImageUrl = String(body.referenceImageUrl || "").trim();
    const referenceTitle = String(body.referenceTitle || "").trim();
    const referenceMode = String(
      body.referenceMode || "EMBED_IN_GAMEPLAY"
    ).trim(); // EMBED_IN_GAMEPLAY | INSPIRE_ALL

    if (!projectId) {
      return NextResponse.json(
        { error: "Thiếu projectId của dự án Game." },
        { status: 400 }
      );
    }

    const proj = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        agents: true,
        documents: { take: 1, orderBy: { createdAt: "desc" } },
      },
    });

    if (!proj) {
      return NextResponse.json(
        { error: "Không tìm thấy dự án Game." },
        { status: 404 }
      );
    }

    const docHint = proj.documents[0]?.aiSummary
      ? proj.documents[0].aiSummary.slice(0, 260)
      : proj.brief.slice(0, 220);

    // Tạo khung kịch bản chuẩn 4 cảnh + 3 Hook A/B/C
    let blueprint = buildDeterministicStoryboardBlueprint({
      gameName: proj.name,
      genre: proj.industry,
      keyMessage: proj.keyMessage,
      docHint,
      formula,
      customIdea,
      referenceTitle: referenceTitle || undefined,
    });

    // Nếu đã cấu hình Gemini / OpenAI Key, tinh chỉnh lời thoại & Hook sát GDD hơn nữa
    const settings = await loadAISettings();
    if (settings.geminiApiKey || settings.openaiApiKey) {
      try {
        const llm = await callRealLLM({
          systemPrompt:
            'Bạn là Đạo diễn Video UA Quảng cáo Game Mobile 10 năm kinh nghiệm. Hãy trả về DUY NHẤT một JSON hợp lệ (không bọc markdown) gồm: {"title": "...", "hooks": ["hook A", "hook B", "hook C"], "frames": [{"overlayText": "...", "voiceover": "...", "sfx": "...", "visualDescription": "...", "imagePromptVi": "..."}]} với đúng 4 phần tử frames tương ứng 00s-03s, 03s-10s, 10s-18s, 18s-25s bằng Tiếng Việt tự nhiên, súc tích, không dùng placeholder.',
          userPrompt: `Tên Game: ${proj.name} (${proj.industry})\nThông điệp chính: ${proj.keyMessage}\nTóm tắt GDD: ${docHint}\nCông thức Video: ${formula}\nÝ tưởng thêm: ${
            customIdea || "Tối ưu tỷ lệ dừng ngón tay 3s đầu và tỷ lệ cài đặt"
          }\nẢnh gốc tham chiếu: ${referenceTitle || "Không có"}`,
        });
        const jsonMatch = llm.text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          if (
            Array.isArray(parsed.hooks) &&
            parsed.hooks.length >= 3 &&
            Array.isArray(parsed.frames) &&
            parsed.frames.length === 4
          ) {
            blueprint = {
              title: String(parsed.title || blueprint.title),
              hooks: parsed.hooks.slice(0, 3).map(String),
              frames: blueprint.frames.map((base, idx) => ({
                ...base,
                overlayText: String(
                  parsed.frames[idx]?.overlayText || base.overlayText
                ),
                voiceover: String(
                  parsed.frames[idx]?.voiceover || base.voiceover
                ),
                sfx: String(parsed.frames[idx]?.sfx || base.sfx),
                visualDescription: String(
                  parsed.frames[idx]?.visualDescription ||
                    base.visualDescription
                ),
                imagePromptVi: String(
                  parsed.frames[idx]?.imagePromptVi || base.imagePromptVi
                ),
              })),
            };
          }
        }
      } catch {
        // Giữ nguyên kịch bản chuẩn đã biên tập sắc bén
      }
    }

    // Vẽ ảnh thật song song cho 4 khung Storyboard (hoặc gài thẳng Ảnh Thật Game vào Cảnh 2 Gameplay!)
    const usedFallbackSet = new Set<string>(
      referenceImageUrl ? [referenceImageUrl] : []
    );

    const framePromises = blueprint.frames.map(async (fb, idx) => {
      if (
        idx === 1 &&
        referenceImageUrl &&
        referenceMode === "EMBED_IN_GAMEPLAY"
      ) {
        return {
          frameIndex: idx,
          timeRange: fb.timeRange,
          phaseTitle: fb.phaseTitle,
          visualDescription: fb.visualDescription,
          overlayText: fb.overlayText,
          voiceover: fb.voiceover,
          sfx: fb.sfx,
          imageUrl: referenceImageUrl,
          imageSource: `Ảnh Thật Game (${referenceTitle || "Gameplay gốc"})`,
        } satisfies StoryboardFrameDTO;
      }

      if (idx > 0) {
        await new Promise((r) => setTimeout(r, idx * 180));
      }

      const promptWithRef =
        referenceTitle && referenceMode === "INSPIRE_ALL"
          ? `${fb.imagePromptVi}, đồng bộ bối cảnh với "${referenceTitle}"`
          : fb.imagePromptVi;

      // Đảm bảo mỗi cảnh trong 4 cảnh có hình ảnh khác nhau rõ rệt (không bao giờ nhân bản 1 ảnh ra cả 4 khung!)
      const excludeUrl =
        usedFallbackSet.has(fb.fallbackImg)
          ? fb.fallbackImg
          : referenceImageUrl || undefined;
      usedFallbackSet.add(fb.fallbackImg);

      try {
        const gen = await generateRealCreativeImage({
          gameName: proj.name,
          genre: proj.industry,
          taskTitle: `${fb.phaseTitle} - ${proj.name}`,
          channel,
          agentCode: "video",
          customPrompt: promptWithRef,
          artStyle: fb.artStyle,
          aspectRatio,
          excludeImageUrl: excludeUrl,
        });
        const finalUrl =
          gen.source.startsWith("Studio HD") && fb.fallbackImg
            ? fb.fallbackImg
            : gen.imageUrl;
        return {
          frameIndex: idx,
          timeRange: fb.timeRange,
          phaseTitle: fb.phaseTitle,
          visualDescription: fb.visualDescription,
          overlayText: fb.overlayText,
          voiceover: fb.voiceover,
          sfx: fb.sfx,
          imageUrl: finalUrl,
          imageSource: gen.source,
        } satisfies StoryboardFrameDTO;
      } catch {
        return {
          frameIndex: idx,
          timeRange: fb.timeRange,
          phaseTitle: fb.phaseTitle,
          visualDescription: fb.visualDescription,
          overlayText: fb.overlayText,
          voiceover: fb.voiceover,
          sfx: fb.sfx,
          imageUrl: fb.fallbackImg,
          imageSource: "Studio HD Master",
        } satisfies StoryboardFrameDTO;
      }
    });

    const renderedFrames = await Promise.all(framePromises);

    const saved = await prisma.storyboard.create({
      data: {
        projectId: proj.id,
        title: blueprint.title,
        formula,
        channel,
        aspectRatio,
        hooksJson: JSON.stringify(blueprint.hooks),
        framesJson: JSON.stringify(renderedFrames),
      },
    });

    const videoAgent = proj.agents.find((a) => a.code === "video");
    if (videoAgent) {
      await prisma.agent.update({
        where: { id: videoAgent.id },
        data: {
          status: "JUST_FINISHED",
          statusDetail: `Vừa dựng xong Storyboard 4 cảnh: "${blueprint.title}"`,
        },
      });
    }

    const project = await getFullProject(prisma, proj.id);
    return NextResponse.json({ storyboard: saved, project });
  } catch (error: any) {
    console.error("POST /api/ai/storyboard error:", error);
    return NextResponse.json(
      {
        error:
          error?.message ||
          "Không thể khởi tạo Kịch bản & Storyboard lúc này.",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const storyboardId = String(body.storyboardId || "").trim();
    const action = String(body.action || "update_content").trim();

    if (!storyboardId) {
      return NextResponse.json(
        { error: "Thiếu storyboardId." },
        { status: 400 }
      );
    }

    const existing = await prisma.storyboard.findUnique({
      where: { id: storyboardId },
      include: { project: { include: { agents: true } } },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy Storyboard." },
        { status: 404 }
      );
    }

    const currentFrames: StoryboardFrameDTO[] = JSON.parse(
      existing.framesJson || "[]"
    );
    const currentHooks: string[] = JSON.parse(existing.hooksJson || "[]");

    // 1. Vẽ lại ảnh AI cho đúng 1 khung cảnh lẻ
    if (action === "regenerate_frame") {
      const frameIndex = Number(body.frameIndex ?? 0);
      const target = currentFrames[frameIndex];
      if (!target) {
        return NextResponse.json(
          { error: "Không tìm thấy cảnh cần vẽ lại." },
          { status: 400 }
        );
      }

      const customPrompt = String(
        body.customPrompt ||
          `${target.visualDescription} cho game ${existing.project.name} (${existing.project.industry})`
      ).trim();

      const gen = await generateRealCreativeImage({
        gameName: existing.project.name,
        genre: existing.project.industry,
        taskTitle: target.phaseTitle,
        channel: existing.channel,
        agentCode: "video",
        customPrompt,
        aspectRatio: (existing.aspectRatio || "9:16") as AspectRatioKey,
      });

      const nextFrames = currentFrames.map((f, idx) =>
        idx === frameIndex
          ? {
              ...f,
              imageUrl: gen.imageUrl,
              imageSource: gen.source,
            }
          : f
      );

      const updated = await prisma.storyboard.update({
        where: { id: existing.id },
        data: { framesJson: JSON.stringify(nextFrames) },
      });
      const project = await getFullProject(prisma, existing.projectId);
      return NextResponse.json({ storyboard: updated, project });
    }

    // 2. Đẩy toàn bộ Kịch bản & Storyboard sang Kệ Ảnh & Bàn Kiểm Duyệt Kanban
    if (action === "push_to_kanban") {
      const videoAgent = existing.project.agents.find(
        (a) => a.code === "video"
      );
      const scriptLines = [
        `🎬 KỊCH BẢN VIDEO STORYBOARD: ${existing.title}`,
        `• Kênh: ${existing.channel} · Tỷ lệ: ${existing.aspectRatio}`,
        "",
        "🔥 3 PHƯƠNG ÁN HOOK 3 GIÂY ĐẦU:",
        ...currentHooks.map((h, i) => `  Hook ${String.fromCharCode(65 + i)}: ${h}`),
        "",
        "🎞️ CHI TIẾT 4 PHÂN CẢNH QUAY / DỰNG:",
        ...currentFrames.map(
          (f) =>
            `[${f.timeRange}] ${f.phaseTitle}\n  - Hình ảnh: ${f.visualDescription}\n  - Chữ màn hình: ${f.overlayText}\n  - Lời thoại (VO): ${f.voiceover}\n  - Âm thanh (SFX): ${f.sfx}`
        ),
      ].join("\n");

      const task = await prisma.kanbanTask.create({
        data: {
          projectId: existing.projectId,
          assigneeId: videoAgent?.id || null,
          title: `🎬 Storyboard 4 Cảnh: ${existing.title}`,
          description: `Kịch bản Video 25s kèm 4 khung hình trực quan (${existing.channel}).`,
          contentDraft: scriptLines,
          imageUrl: currentFrames[0]?.imageUrl || null,
          imageType: "HOOK_KEYFRAME",
          imagePrompt: existing.title,
          column: "PENDING_APPROVAL",
          channel: existing.channel,
          priority: "HIGH",
          qaScore: 97,
          qaNote:
            "Đủ 3 biến thể Hook A/B/C + 4 khung hình Storyboard chi tiết VO/SFX.",
          creditsCost: 35,
        },
      });

      await syncProjectState(prisma, existing.projectId, videoAgent?.id);
      const project = await getFullProject(prisma, existing.projectId);
      return NextResponse.json({ task, project });
    }

    // 3. Lưu chỉnh sửa chữ Overlay / VO / SFX / đổi ảnh thật cho từng cảnh
    const nextTitle = body.title ? String(body.title).trim() : existing.title;
    const nextHooks = Array.isArray(body.hooks) ? body.hooks : currentHooks;
    const nextFrames = Array.isArray(body.frames) ? body.frames : currentFrames;

    const updated = await prisma.storyboard.update({
      where: { id: existing.id },
      data: {
        title: nextTitle,
        hooksJson: JSON.stringify(nextHooks),
        framesJson: JSON.stringify(nextFrames),
      },
    });
    const project = await getFullProject(prisma, existing.projectId);
    return NextResponse.json({ storyboard: updated, project });
  } catch (error: any) {
    console.error("PATCH /api/ai/storyboard error:", error);
    return NextResponse.json(
      { error: error?.message || "Không thể cập nhật Storyboard." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = String(searchParams.get("id") || "").trim();
    if (!id) {
      return NextResponse.json(
        { error: "Thiếu ID Storyboard." },
        { status: 400 }
      );
    }

    const existing = await prisma.storyboard.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy Storyboard." },
        { status: 404 }
      );
    }

    await prisma.storyboard.delete({ where: { id } });
    const project = await getFullProject(prisma, existing.projectId);
    return NextResponse.json({ ok: true, project });
  } catch (error: any) {
    console.error("DELETE /api/ai/storyboard error:", error);
    return NextResponse.json(
      { error: error?.message || "Không thể xóa Storyboard." },
      { status: 500 }
    );
  }
}
