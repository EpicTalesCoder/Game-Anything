(() => {
  const words = (text) => text.match(/\S+\s*|^\s+/g) ?? [];
  const revealUnits = (text) => words(text);

  function compileQuestion([markedVi, replyVi, whyVi, answer, extra = {}, enTuple]) {
    const [markedEn, replyEn, whyEn] = enTuple;
    const viText = markedVi.replace('|', '');
    const viTrigger = markedVi.includes('|') ? words(markedVi.split('|')[0]).length : null;
    const enText = markedEn.replace('|', '');
    const enTrigger = markedEn.includes('|') ? words(markedEn.split('|')[0]).length : null;
    return {
      text: viText,
      reply: replyVi,
      why: whyVi,
      answer,
      trigger: viTrigger,
      ...extra,
      en: {
        text: enText,
        reply: replyEn,
        why: whyEn,
        trigger: enTrigger,
      },
    };
  }

  const JURY_RECORD = {
    full: {
      vi: 'Chứng cứ 18B · Video đầy đủ: Chốt phanh tời đã gãy từ ca trước. Chốt móc vẫn khóa nguyên khi Hân rời ca.',
      en: 'Exhibit 18B · Full video admitted: The brake latch snapped before shift change. The hook pin stayed locked when Han signed off.',
    },
    crop: {
      vi: 'Chứng cứ 18A · Đoạn cắt ẩn danh: Hân đứng cạnh bảng điều khiển; khung hình cắt mất cụm tời phanh và chốt móc.',
      en: 'Exhibit 18A · Anonymous crop admitted: Han stands near the panel. The crop hides the brake drum and hook pin.',
    },
  };

  const RULES = {
    '611c': {
      citation: 'FRE 611(c)',
      scope: 'Leading questions should not be used on direct examination except as necessary to develop testimony, and are ordinarily allowed on cross-examination.',
    },
    '801': {
      citation: 'FRE 801(c), 802',
      scope: 'An out-of-court statement offered to prove the truth of the matter asserted is inadmissible unless an exception applies.',
    },
    '401': {
      citation: 'FRE 401–402',
      scope: 'Evidence is relevant only if it tends to make a consequential fact more or less probable.',
    },
    '602': {
      citation: 'FRE 602',
      scope: 'A lay witness may testify to a matter only if evidence shows personal knowledge of that matter.',
    },
    '404b': {
      citation: 'FRE 404(b)(1)–(3)',
      scope: 'Prior acts offered solely to prove character propensity are barred, but noticed acts for knowledge, motive, or absence of mistake may enter.',
    },
    '803-2': {
      citation: 'FRE 803(2)',
      scope: 'A statement relating to a startling event made while the declarant remained under its stress of excitement is admissible.',
    },
    '803-6': {
      citation: 'FRE 803(6)(A)–(E)',
      scope: 'Routine near-time business records kept by a qualified custodian enter unless source or preparation shows untrustworthiness.',
    },
    '805': {
      citation: 'FRE 805',
      scope: 'Hearsay within hearsay is admissible only if each part conforms with an independent hearsay exception.',
    },
    '702': {
      citation: 'FRE 702(a)–(d)',
      scope: 'Expert testimony requires relevant qualification, sufficient facts or data, and a reliable method reliably applied.',
    },
    '901': {
      citation: 'FRE 901(a), (b)(1), (9)',
      scope: 'Authentication requires evidence sufficient to support a finding that the item is what the proponent claims it is.',
    },
  };

  const REASONS = {
    leading: { key: '1', rule: 'FRE 611(c)' },
    hearsay: { key: '2', rule: 'FRE 801(c), 802' },
    relevance: { key: '3', rule: 'FRE 401–402' },
    speculation: { key: '4', rule: 'FRE 602' },
  };

  const ADVANCED_REASONS = {
    character: { key: '1', rule: 'FRE 404(b)' },
    hearsay: { key: '2', rule: 'FRE 802, 803, 805' },
    expert: { key: '3', rule: 'FRE 702' },
    authentication: { key: '4', rule: 'FRE 901' },
  };

  const CASE_ONE = {
    id: 'pharmacy-ledger',
    title: 'Vụ Sổ Kho Nhà Thuốc Đêm',
    pitch: 'Nhà thuốc đêm mất một hộp thuốc kiểm soát đặc biệt. Công tố viên cáo buộc dược sĩ Minh lấy trộm. Bạn là luật sư của Minh.',
    defendant: 'Minh',
    thresholds: { acquit: 90, hung: 70 },
    en: {
      title: 'The Night Pharmacy Ledger',
      pitch: 'A controlled medication box vanished at the night pharmacy. The prosecutor accuses trainee pharmacist Minh. You represent Minh.',
      defendant: 'Minh',
    },
    acts: [
      {
        id: 'direct',
        exam: 'direct',
        examiner: 'prosecutor',
        witness: 'pharmacist',
        title: 'Phần 1 · Dược sĩ ca đêm Khang',
        rule: 'Công tố viên đang hỏi <b>nhân chứng của chính mình</b>. Không được mớm câu trả lời (FRE 611(c)).',
        en: {
          title: 'I · The night pharmacist',
          rule: 'The prosecutor is questioning <b>her own witness</b>. Listen for an answer supplied in the question (FRE 611(c)).',
        },
        questions: [
          compileQuestion([
            'Xin cho biết anh làm việc ở đâu vào ca đêm?',
            'Tôi trực ca đêm tại nhà thuốc góc phố Nguyễn Du.',
            'Câu mở đầu bình thường, hợp lệ. Hãy cho qua.',
            'pass',
            { tutorial: true },
            ['Where do you work during the night shift?', 'I work the overnight shift at the corner pharmacy.', 'An ordinary opening question. Let it stand.'],
          ]),
          compileQuestion([
            'Khoảng hai giờ sáng hôm đó, anh đang làm gì trong quầy?',
            'Tôi đang nhập đơn trực và kiểm tra lại hạn dùng.',
            'Câu hỏi mở để nhân chứng tự trả lời. Hợp lệ.',
            'pass',
            {},
            ['What were you doing behind the counter around two a.m.?', 'Logging night orders and checking expiry dates.', 'An open question leaves the facts to the witness.'],
          ]),
          compileQuestion([
            'Trong tủ thuốc kiểm soát hôm đó bị thiếu chính xác bao nhiêu hộp?',
            'Đối chiếu sổ sáng hôm sau thì thiếu đúng một hộp.',
            'Hỏi trực tiếp sự việc mà nhân chứng biết. Hợp lệ.',
            'pass',
            {},
            ['How many boxes were missing from the controlled cabinet?', 'One box was short when we checked the ledger.', 'Counsel asks for a plain fact the witness knows.'],
          ]),
          compileQuestion([
            'Chìa khóa tủ thuốc đêm đó được treo ở đâu?',
            'Trên móc gỗ mở ngay sau quầy, ai trực cũng thấy.',
            'Câu hỏi mở hợp lệ và câu trả lời giúp ích cho Minh.',
            'pass',
            { good: true },
            ['Where did the cabinet key hang that night?', 'On the open wooden peg behind the counter, in plain sight.', 'Proper open question, and the answer helps the defense.'],
          ]),
          compileQuestion([
            'Anh |tận mắt thấy Minh nhét hộp thuốc vào áo khoác, đúng không?',
            '…Đúng, tôi thấy cậu ấy nhét vào túi áo.',
            '“Đúng không?” mớm sẵn câu trả lời khi hỏi thuận.',
            'leading',
            { ruleId: '611c' },
            ['You |saw Minh slip the box into his coat, didn’t you?', '…Yes. I saw him put it there.', 'Counsel supplied the answer on direct examination.'],
          ]),
          compileQuestion([
            'Bị cáo lúc đó |đang đeo một chiếc ba lô màu xanh đậm, phải vậy không?',
            'Đúng rồi, ba lô xanh đậm.',
            '“Phải vậy không?” gợi ý sẵn đáp án trong câu hỏi thuận.',
            'leading',
            { ruleId: '611c' },
            ['The defendant was |carrying a navy backpack then, right?', 'Yes, a navy backpack.', 'Counsel suggested the backpack color on direct.'],
          ]),
          compileQuestion([
            'Đồng nghiệp |Tùng sau đó kể gì với anh về bị cáo?',
            'Tùng bảo cậu ấy hay thấy Minh lén mở tủ cuối tuần.',
            'Tùng không có mặt tại tòa. Dùng lời Tùng để chứng minh sự thật là gián tiếp.',
            'hearsay',
            { ruleId: '801' },
            ['What did |your coworker Tung tell you later about Minh?', 'He said he often saw Minh snooping near the cabinet.', 'Tung is not testifying. His out-of-court claim is offered as true.'],
          ]),
          compileQuestion([
            'Quản lý ca sáng |nói với anh camera hành lang quay được gì?',
            'Quản lý bảo camera quay thấy Minh đi qua cửa kho.',
            'Lời kể ngoài tòa của quản lý không thể thay cho băng gốc.',
            'hearsay',
            { ruleId: '801' },
            ['What did |the morning manager tell you the hallway video showed?', 'He said it showed Minh walking past the stockroom.', 'The manager’s out-of-court claim cannot replace the video exhibit.'],
          ]),
          compileQuestion([
            'Bị cáo hồi học phổ thông |thường đá bóng ở vị trí nào?',
            'Nghe nói cậu ấy đá hậu vệ trái.',
            'Chuyện đá bóng thời đi học không liên quan đến hộp thuốc mất.',
            'relevance',
            { ruleId: '401' },
            ['What position did |Minh play on his high school soccer team?', 'I hear he played left back.', 'High school sports have no bearing on the missing box.'],
          ]),
          compileQuestion([
            'Anh thích uống |loại cà phê nào khi trực ca đêm?',
            'Tôi hay uống cà phê sữa đá.',
            'Sở thích cà phê không liên quan gì đến vụ án.',
            'relevance',
            { ruleId: '401' },
            ['What |kind of coffee do you drink on night shifts?', 'I usually drink iced milk coffee.', 'His coffee preference is unrelated to the case.'],
          ]),
        ],
      },
      {
        id: 'cross',
        exam: 'cross',
        examiner: 'prosecutor',
        witness: 'courier',
        title: 'Phần 2 · Công tố thẩm vấn chéo nhân chứng giao hàng Thảo',
        rule: 'Công tố viên đang <b>thẩm vấn chéo nhân chứng bên bạn</b>: được phép mớm ý (FRE 611(c)(1)), hãy canh lời khai gián tiếp và chuyện ngoài lề.',
        en: {
          title: 'II · Cross-examining the courier',
          rule: 'The prosecutor is cross-examining <b>your witness</b>. Leading is allowed here (FRE 611(c)(1)). Watch for hearsay and tangents.',
        },
        questions: [
          compileQuestion([
            'Chị và Minh học cùng trường dược trước đây, đúng không?',
            'Đúng, chúng tôi học chung khóa ba năm.',
            'Trong thẩm vấn chéo được phép hỏi mớm ý. Câu này hợp lệ.',
            'pass',
            { tutorial: true },
            ['You and Minh attended the same pharmacy school, didn’t you?', 'Yes. We were in the same class for three years.', 'Leading phrasing is allowed on cross-examination.'],
          ]),
          compileQuestion([
            'Đêm hôm đó chị chỉ đứng giao hàng ngoài sảnh trước, phải không?',
            '…Đúng, tôi không vào bên trong.',
            'Hỏi mớm ý khi thẩm vấn chéo về vị trí nhân chứng là hợp lệ.',
            'pass',
            {},
            ['You stayed in the front lobby during that delivery, didn’t you?', '…Yes. I never went past the front desk.', 'Leading on cross is proper here.'],
          ]),
          compileQuestion([
            'Chị chỉ nghe nói Minh ở phòng sau chứ không tận mắt thấy, đúng không?',
            'Đúng, cậu ấy nhắn lại cho tôi như vậy.',
            'Thẩm vấn chéo có thể làm rõ giới hạn hiểu biết trực tiếp của nhân chứng.',
            'pass',
            {},
            ['You only heard he was in back. You didn’t see him there, right?', 'No, I didn’t see him there myself.', 'Cross may establish the limits of the witness’s knowledge.'],
          ]),
          compileQuestion([
            'Chuyến giao hàng đó đến lúc một giờ năm mươi sáng, đúng chứ?',
            'Đúng, tôi ký biên nhận lúc đó.',
            'Câu hỏi mớm ý hợp lệ trong thẩm vấn chéo.',
            'pass',
            {},
            ['Your delivery arrived at one fifty in the morning, correct?', 'Yes. I signed the slip right then.', 'A proper leading question on cross-examination.'],
          ]),
          compileQuestion([
            'Chị gái bị cáo |từng nói với chị rằng cậu ấy đang kẹt tiền, phải không?',
            'Cô ấy… có nói với tôi chuyện đó.',
            'Dù được mớm ý, lời kể ngoài tòa của chị gái vẫn là lời khai gián tiếp.',
            'hearsay',
            { ruleId: '801' },
            ['Didn’t |Minh’s sister tell you he was short on cash that month?', 'She did mention that to me…', 'Leading is allowed, yet her out-of-court claim is still hearsay.'],
          ]),
          compileQuestion([
            'Bảo vệ tòa nhà |kể với chị rằng đã thấy Minh đi cửa sau, đúng không?',
            'Anh bảo vệ có kể lại như thế.',
            'Chép lại lời ngoài tòa của bảo vệ để buộc tội là lời khai gián tiếp.',
            'hearsay',
            { ruleId: '801' },
            ['Didn’t |the building guard tell you he saw Minh slip out back?', 'That’s what the guard told me.', 'The guard’s out-of-court account is offered for its truth.'],
          ]),
          compileQuestion([
            'Nhà chị |hiện đang nuôi mấy con mèo cảnh?',
            'Ba con mèo mướp.',
            'Số mèo ở nhà không liên quan gì đến vụ mất thuốc.',
            'relevance',
            { ruleId: '401' },
            ['How many |house cats do you keep at your apartment?', 'Three tabby cats.', 'Her pets have nothing to do with the charge.'],
          ]),
          compileQuestion([
            'Dạo này chị |có đang tìm việc làm thêm cuối tuần không?',
            'Tôi cũng đang xem vài chỗ.',
            'Việc chị tìm việc mới không làm sáng tỏ tình tiết đêm đó.',
            'relevance',
            { ruleId: '401' },
            ['Have you been |looking for a weekend side job lately?', 'I’ve been checking a few postings.', 'Her job search has no bearing on the missing box.'],
          ]),
        ],
      },
      {
        id: 'inspector',
        exam: 'direct',
        examiner: 'prosecutor',
        witness: 'auditor',
        unlock: 'speculation',
        title: 'Phần 3 · Thanh tra kho thuốc Lan',
        rule: 'Hỏi thuận cấm mớm ý; nhân chứng chỉ được nói điều <b>tự mình chứng kiến</b> (FRE 602). Lý do mới: <b>4 Suy đoán</b>.',
        en: {
          title: 'III · The compliance auditor',
          rule: 'The auditor arrived the next morning. <b>Personal knowledge</b> covers only what she perceived (FRE 602). New ground: <b>4 Speculation</b>.',
        },
        questions: [
          compileQuestion([
            'Bà Lan, xin hãy giới thiệu chức danh của bà tại chuỗi nhà thuốc.',
            'Tôi là Lan, thanh tra kiểm soát kho thuốc.',
            'Câu mở đầu giới thiệu nhân chứng hợp lệ.',
            'pass',
            { tutorial: true },
            ['Ms. Lan, please state your role with the pharmacy group.', 'Lan. I lead inventory compliance audits.', 'A proper opening question.'],
          ]),
          compileQuestion([
            'Bà phụ trách kiểm toán kho thuốc này được bao lâu rồi?',
            'Được bảy năm nay rồi.',
            'Nhân chứng biết rõ thâm niên công tác của mình.',
            'pass',
            {},
            ['How long have you audited this pharmacy’s inventory?', 'Seven years now.', 'The witness knows her own work history.'],
          ]),
          compileQuestion([
            'Lúc hai giờ sáng hôm mất thuốc, bà có ở nhà thuốc không?',
            'Không, tôi chỉ đến kiểm kho lúc tám giờ sáng hôm sau.',
            'Câu hỏi hợp lệ và chứng tỏ bà không có mặt lúc xảy ra sự việc.',
            'pass',
            { good: true },
            ['Were you at the pharmacy at two a.m. when the box vanished?', 'No. I arrived for the count at eight the next morning.', 'Proper question that establishes she was absent that night.'],
          ]),
          compileQuestion([
            'Theo bà |đoán, vì sao Minh lại muốn lấy hộp thuốc đó?',
            'Chắc là cậu ấy đang nợ tiền bên ngoài.',
            'Bà không có mặt và không thể đoán suy nghĩ người khác.',
            'speculation',
            { ruleId: '602' },
            ['Why do you |think Minh wanted to take that medication box?', 'Maybe he owed money to someone.', 'She cannot guess another person’s motive without personal knowledge.'],
          ]),
          compileQuestion([
            'Khi tự tay kiểm đếm buổi sáng, bà thấy thiếu chính xác mấy hộp?',
            'Thiếu đúng một hộp thuốc kiểm soát.',
            'Bà tự mình đếm kho nên có hiểu biết trực tiếp.',
            'pass',
            {},
            ['When you counted the shelf yourself that morning, how many were short?', 'One controlled box.', 'She counted the shelf herself.'],
          ]),
          compileQuestion([
            'Khi tự mình xem nhật ký quét thẻ sáng đó, bà thấy gì?',
            'Có hai lượt quẹt thẻ lỗi không khớp mã nhân viên của Minh.',
            'Bà kể lại dữ liệu mình tự xem và chi tiết này có lợi cho Minh.',
            'pass',
            { good: true },
            ['What did you personally see on the badge reader log that morning?', 'Two failed badge scans that did not match Minh’s staff ID.', 'She read the log herself, and it helps the defense.'],
          ]),
          compileQuestion([
            'Dược sĩ |Khang đã nói với bà rằng anh ta thấy ai cầm hộp thuốc?',
            'Anh ta bảo thấy Minh cầm đi.',
            'Lời kể lại điều Khang nói ngoài tòa là lời khai gián tiếp.',
            'hearsay',
            { ruleId: '801' },
            ['Who did |pharmacist Khang tell you he saw taking the box?', 'He told me he saw Minh take it.', 'Khang’s earlier statement is offered for its truth.'],
          ]),
          compileQuestion([
            'Minh |vốn hay lơ là quy trình niêm phong tủ thuốc, đúng không?',
            'Đúng vậy.',
            '“Đúng không?” mớm sẵn nhận định trong câu hỏi thuận.',
            'leading',
            { ruleId: '611c' },
            ['Isn’t it true |Minh often ignores the cabinet seal rules?', 'Yes, that’s true.', 'On direct, counsel supplies the conclusion instead of asking openly.'],
          ]),
          compileQuestion([
            'Chương trình |tích điểm thành viên của nhà thuốc tính như thế nào?',
            'Mỗi mười nghìn đồng được một điểm.',
            'Chính sách tích điểm không liên quan đến vụ mất thuốc.',
            'relevance',
            { ruleId: '401' },
            ['How does |your pharmacy loyalty card point system work?', 'One point per dollar spent.', 'The loyalty program has nothing to do with the missing box.'],
          ]),
          compileQuestion([
            'Bà có thể |đoán xem lúc hai giờ sáng Khang có quên khóa tủ không?',
            'Chắc anh ta vẫn khóa cẩn thận như mọi khi.',
            'Bà không có mặt ban đêm nên mọi phỏng đoán đều vi phạm FRE 602.',
            'speculation',
            { ruleId: '602' },
            ['Could you |guess whether Khang forgot to lock the cabinet at two?', 'He probably locked it as usual.', 'She was not there and has no personal knowledge to guess.'],
          ]),
          compileQuestion([
            'Bóng người trong bản trích xuất |chắc chắn là bị cáo Minh, phải không?',
            'Tôi… tôi nghĩ đúng là cậu ấy.',
            '“Phải không?” ép sẵn đáp án khi hỏi thuận.',
            'leading',
            { ruleId: '611c' },
            ['The figure in that hallway export |must have been Minh, right?', 'I… I suppose so.', 'Counsel supplied the identification on direct examination.'],
          ]),
          compileQuestion([
            'Sau khi chốt biên bản kiểm kho, bà có báo công an không?',
            'Có, tôi trình báo vào trưa hôm đó.',
            'Nhân chứng có thể kể lại hành động của chính mình.',
            'pass',
            {},
            ['Did you file a report with the police after your audit?', 'Yes, at noon that day.', 'The witness can recount her own actions.'],
          ]),
        ],
      },
    ],
  };

  const CASE_TWO = {
    id: 'harbor-crane',
    title: 'Sự Cố Cần Cẩu Bến Số 9',
    pitch: 'Cần cẩu bến số 9 rơi móc cáp khi đang hạ kiện hàng đêm. Công tố buộc tội kỹ sư bảo trì Hân ký khống biên bản. Bạn bào chữa cho Hân.',
    defendant: 'Hân',
    thresholds: { acquit: 153, hung: 139 },
    en: {
      title: 'The Pier 9 Crane Failure',
      pitch: 'Pier 9’s dock crane dropped its load hook during a night lift. The prosecutor charges safety engineer Han with falsifying inspection logs. You represent Han.',
      defendant: 'Han',
    },
    acts: [
      {
        id: 'supervisor',
        exam: 'direct',
        examiner: 'prosecutor',
        witness: 'foreman',
        title: 'Phần 1 · Quản đốc bến cảng Hùng',
        rule: 'Chuyện cũ có thể chứng minh bị cáo biết gì, <b>không được dùng để quy chụp thói quen phạm lỗi</b> (FRE 404(b)).',
        en: {
          title: 'I · The dockyard foreman',
          rule: 'A prior act can show knowledge or motive. <b>Object when offered only to prove character habit (FRE 404(b)).</b>',
        },
        questions: [
          compileQuestion([
            'Ông Hùng, trước ca đêm hôm đó, ông phụ trách khu vực nào ở bến số 9?',
            'Khu cẩu giàn phía đông. Tôi trực tiếp ký bàn giao mỗi tối.',
            'Nhân chứng nói về nhiệm vụ thường ngày của chính mình.',
            'pass',
            { tutorial: true },
            ['Mr. Hung, which part of Pier 9 did you supervise before that night shift?', 'The east gantry bay. I sign the handover log each evening.', 'He is describing his own job duties.'],
          ]),
          compileQuestion([
            'Khi bàn giao ca lúc mười tám giờ, ông tự tay kiểm tra chốt khóa tời ở đâu?',
            'Ở chốt gài phía ngoài. Khi đó tời đang nghỉ trên giá đỡ.',
            'Ông kể lại thao tác tự mình thực hiện.',
            'pass',
            {},
            ['Where did you personally check the winch lock during the six p.m. handover?', 'At the outer pin. The drum was resting on its cradle.', 'He personally inspected that lock.'],
          ]),
          compileQuestion([
            'Đứng từ chòi điều phối, ông có nhìn thấy cụm phanh trên tháp cẩu không?',
            'Không. Mái che thép chắn mất cụm phanh phía sau.',
            'Câu hỏi hợp lệ về tầm nhìn và câu trả lời có lợi cho Hân.',
            'pass',
            { good: true },
            ['From the dispatch booth, could you see the brake assembly atop the crane?', 'No. The steel hood blocked the rear brake housing from below.', 'He can describe his line of sight, and it helps the defense.'],
          ]),
          compileQuestion([
            'Sau khi còi báo động reo, ông tự tay kiểm tra bảng điện thấy gì?',
            'Cần ngắt phụ nằm ở vị trí mở, không có vết cháy khét.',
            'Ông tự mình quan sát bảng điện, câu trả lời có lợi cho Hân.',
            'pass',
            { good: true },
            ['After the alarm rang, what did you personally find on the breaker panel?', 'The auxiliary trip switch stood open, with no scorch marks.', 'He personally inspected the panel, helping the defense.'],
          ]),
          compileQuestion([
            'Theo thông báo trước phiên tòa, Hân từng tháo cụm cảm biến phanh tháng trước. Chúng tôi chỉ hỏi vì sao cậu ấy biết công tắc này hay kẹt.',
            'Cậu ấy từng thay lò xo công tắc đó và tôi có chỉ chỗ kẹt cho cậu ấy.',
            'Mục đích đã thông báo trước nhằm chứng minh sự hiểu biết kỹ thuật, không quy chụp tính cách.',
            'pass',
            { ruleId: '404b' },
            ['Under our pretrial notice about last month’s repair, Han disassembled that brake sensor. We ask only how he knew the switch could stick.', 'He replaced its spring once, and I showed him where it binds.', 'The noticed purpose is technical knowledge, not character propensity.'],
          ]),
          compileQuestion([
            'Trong phạm vi thông báo trước phiên tòa, ông đã đưa bảng phân ca mới nào cho Hân khi điều chuyển cậu ấy khỏi tổ cẩu nặng để làm rõ động cơ?',
            'Bản tôi đưa cho cậu ấy đã đổi tên trưởng nhóm sang người khác.',
            'Việc điều chuyển liên quan trực tiếp đến động cơ cụ thể đã thông báo trước.',
            'pass',
            { ruleId: '404b' },
            ['For the limited purpose in our pretrial notice, which roster did you hand Han when removing him from heavy lifts as a possible motive?', 'I handed him the sheet with another name in the lead slot.', 'The reassignment is offered for a specific motive linked to this job.'],
          ]),
          compileQuestion([
            'Ở lần bảo trì đã thông báo trước, Hân tự thử van xả áp. Chỉ để chứng minh cậu ấy biết van phản ứng ra sao dưới tải, cậu ấy đã làm gì?',
            'Cậu ấy gạt cần chậm lại để xem kim đồng hồ tụt áp.',
            'Thử nghiệm trước chứng minh hiểu biết về cơ chế vận hành van.',
            'pass',
            { ruleId: '404b' },
            ['In an earlier test noticed before trial, Han bled the pressure valve himself. Offered only to show he knew how it reacts under load, what did he do?', 'He eased the lever to watch the gauge drop.', 'The prior test bears directly on knowledge of the valve.'],
          ]),
          compileQuestion([
            'Ông từng thấy Hân ký tắt phiếu kiểm tra tháng trước. Công tố nêu việc đó |chỉ để chứng minh Hân luôn cẩu thả và tối đó cũng làm vậy.',
            'Tôi thấy cậu ấy đánh dấu liền ba ô một lúc.',
            'Dùng chuyện cũ chỉ để suy ra thói quen tái phạm là vi phạm FRE 404(b).',
            'character',
            { ruleId: '404b' },
            ['You saw Han skip a checklist box last month. We offer that prior act |solely to show he is reckless by habit and did it again that night.', 'I saw him check three boxes at once.', 'The prior incident is offered solely to infer repeat conduct.'],
          ]),
          compileQuestion([
            'Hãy gạt bến số 9 sang một bên. Năm ngoái Hân tự ý lấy dây cáp dự phòng. Chúng tôi đưa ra |chỉ để chứng minh cậu ấy luôn phớt lờ quy định.',
            'Cuộn cáp mất một đoạn và tôi thấy cậu ấy mang đi.',
            'Không thể lấy một lần vi phạm cũ để kết luận lần này phạm lỗi tương tự.',
            'character',
            { ruleId: '404b' },
            ['Set Pier 9 aside for a moment. Last year Han took spare cable without a slip. We offer that act |solely to show he breaks safety rules again and again.', 'A coil came up short, and I saw him take it.', 'A prior rule break cannot alone prove propensity on this night.'],
          ]),
          compileQuestion([
            'Ông thấy Hân từng để quên mũ bảo hộ ở bến số 4. Công tố nêu chuyện đó |chỉ để bồi thẩm đoàn thấy cậu ấy có tính bất cẩn.',
            'Cậu ấy bỏ mũ ở cầu thang mà không mang theo.',
            'Suy luận duy nhất được nêu là hành động theo tính cách cẩu thả.',
            'character',
            { ruleId: '404b' },
            ['You saw Han leave gear at Pier 4 before. We present that old incident |solely to ask the jury to see him as careless by nature.', 'He left his helmet on the stairs.', 'The only proposed inference is conduct in line with character.'],
          ]),
          compileQuestion([
            'Bào chữa chưa mở tranh luận về nhân thân. Tuy vậy, chúng tôi nêu án phạt cũ |chỉ vì người từng bị kỷ luật dễ ký khống biên bản hơn.',
            'Đúng là năm kia cậu ấy từng bị nhắc nhở vì chậm nộp sổ.',
            'Không có suy luận độc lập nào ngoài quy chụp nhân thân từ án phạt cũ.',
            'character',
            { ruleId: '404b' },
            ['The defense has not put character at issue. Still, we offer that old reprimand |solely because someone reprimanded before is more likely to falsify logs.', 'He was written up once for a late log.', 'No inference independent of propensity is offered.'],
          ]),
          compileQuestion([
            'Ông từng thấy Hân vội vàng đóng nắp hộp số ở xưởng cũ. Chúng tôi nêu việc này |chỉ để chứng minh khuynh hướng làm ẩu của bị cáo.',
            'Cậu ấy đóng nắp trước khi kiểm tra vòng đệm.',
            'Đó là suy diễn thiên hướng tính cách, không phải thói quen kỹ thuật.',
            'character',
            { ruleId: '404b' },
            ['You saw Han rush a gearbox cover at the old yard. We offer that incident |solely to prove a disposition to cut corners here.', 'He closed the cover before checking the seal.', 'That inference runs through character propensity.'],
          ]),
          compileQuestion([
            'Hai năm trước Hân từng bỏ qua bước đo dầu thủy lực một lần. Chúng tôi chỉ muốn dùng lần đó |để suy ra bản chất làm việc qua loa lần này.',
            'Hồi đó cậu ấy quên ghi chỉ số bình dầu.',
            'Một sai sót đơn lẻ trong quá khứ không được dùng để quy chụp bản chất.',
            'character',
            { ruleId: '404b' },
            ['Two years back Han skipped a fluid check once. We offer that single past mistake |solely to infer he acted true to careless character.', 'He missed recording the tank level back then.', 'One prior mistake cannot prove action in conformity with character.'],
          ]),
          compileQuestion([
            'Để chứng minh Hân không siết bu-lông phanh, sáng hôm sau khi đã bình tĩnh uống trà, |thợ máy bến tàu đã nói gì với ông?',
            'Anh ta bảo chắc chắn Hân đã quên siết con tán chính.',
            'Lời kể lại bình tĩnh sáng hôm sau không có ngoại lệ kích động khẩn cấp.',
            'hearsay',
            { ruleId: '803-2' },
            ['To prove Han left the bolt loose, what did |the dock mechanic tell you over tea the next morning, after he had calmed down?', 'He said Han must have left the main nut loose.', 'A calm account the next morning has no hearsay exception here.'],
          ]),
        ],
      },
      {
        id: 'signaler',
        exam: 'direct',
        examiner: 'prosecutor',
        witness: 'signaler',
        title: 'Phần 2 · Tín hiệu viên ca đêm Vy',
        rule: 'Hãy nghe trạng thái người nói: lời thốt ra <b>trong cơn hoảng loạn tức thì</b> về sự cố có thể được chấp nhận (FRE 803(2)).',
        en: {
          title: 'II · The night signaler',
          rule: 'Listen for the speaker’s state. <b>A startled outcry</b> about the shock event can enter (FRE 803(2)).',
        },
        questions: [
          compileQuestion([
            'Chị Vy, trước khi dây cáp đứt lúc nửa đêm, chị đang đứng làm nhiệm vụ gì?',
            'Tôi đứng ở mép bến soi đèn tín hiệu cho cẩu hạ hàng.',
            'Tín hiệu viên mô tả công việc của chính mình trước sự cố.',
            'pass',
            { tutorial: true },
            ['Ms. Vy, what were you doing on the pier before the cable snapped?', 'Guiding the crane drop with my hand lamp.', 'She is describing her own duties.'],
          ]),
          compileQuestion([
            'Trước khi có người hét lên, tự tai chị nghe thấy âm thanh gì từ tháp cẩu?',
            'Một tiếng rắc giòn như thép gãy, rồi tiếng tời quay rít.',
            'Chị chỉ kể lại âm thanh mình tự nghe thấy.',
            'pass',
            {},
            ['Before anyone shouted, what sounds did you personally hear from the crane tower?', 'One sharp crack, then the winch spinning fast.', 'She is describing sounds she heard herself.'],
          ]),
          compileQuestion([
            'Khi tự mình chạy đến tủ điều khiển, chị nhìn thấy đèn báo nào sáng?',
            'Đèn áp suất dầu đỏ rực, còn đèn khóa móc vẫn xanh.',
            'Chị mô tả đèn báo mình tận mắt thấy, giúp ích cho Hân.',
            'pass',
            { good: true },
            ['When you ran to the control box yourself, which warning light did you see lit?', 'The hydraulic pressure lamp glowed red, while the hook lock read green.', 'She describes what she saw, helping the defense.'],
          ]),
          compileQuestion([
            'Sau khi cất bộ đàm, chị đi bộ từ mép cầu tàu về trạm trực mất bao lâu?',
            'Chưa tới bốn mươi giây vì tôi chạy gần như suốt đoạn.',
            'Nhân chứng có thể ước lượng thời gian quãng đường mình đã đi.',
            'pass',
            {},
            ['After holstering your radio, about how long did it take you to walk back to the booth?', 'Under forty seconds. I was nearly jogging.', 'She can estimate the time of a trip she made.'],
          ]),
          compileQuestion([
            'Móc thép rơi sầm xuống sàn. Cậu phụ cẩu tận mắt thấy, ngồi thụp xuống run rẩy và hét ngay lúc đó về chốt phanh. Cậu ấy hét câu gì?',
            '“Đừng chạm vào! Chốt phanh tự bung ra rồi!” Cậu ấy vẫn còn run.',
            'Lời hét liên quan trực tiếp đến sự cố vừa xảy ra khi người nói vẫn hoảng sợ.',
            'pass',
            { ruleId: '803-2' },
            ['The heavy hook crashed onto the deck. The deckhand saw it, dropped down shaking, and yelled right then about the brake latch. What did he shout?', '“Don’t touch it! The brake latch popped loose!”', 'The shout concerned the startling drop while shock persisted.'],
          ]),
          compileQuestion([
            'Chị vừa tới lúc thanh giằng va mạnh vào cột thép. Thợ hàn thở dốc, tay run lẩy bẩy gào lên thanh giằng gãy từ đâu?',
            '“Không phải tại móc! Thanh giằng sụt từ ổ đỡ trên cao!”',
            'Lời nói thốt ra khi cơn hoảng loạn từ cú va chạm vẫn đang tiếp diễn.',
            'pass',
            { ruleId: '803-2' },
            ['You arrived as the brace slammed the steel post. Still gasping and shaking, what did the welder yell about where the brace broke?', '“Not the hook! The upper bearing sheared free!”', 'He was still under the stress of the slam and spoke about it.'],
          ]),
          compileQuestion([
            'Năm phút sau cú nổ đèn pha, cậu thực tập vẫn ôm đầu run rẩy tại chỗ. Cậu ấy buột miệng nói gì về cầu dao khi đèn nổ?',
            '“Cầu dao tổng… nó sập xuống trước tiên!”',
            'Khoảng cách năm phút không loại trừ ngoại lệ khi cơn sốc vẫn còn và lời nói đúng về sự kiện.',
            'pass',
            { ruleId: '803-2' },
            ['Five minutes after the floodlight mast fell, the intern was still trembling with hands on his head. What did he blurt about the breaker?', '“The main breaker… it dropped first!”', 'Five minutes does not bar the rule while shock persists.'],
          ]),
          compileQuestion([
            'Thợ cẩu thấy cần trục nghiêng bất ngờ, sợ đến đánh rơi bộ đàm. Khi chị chạy tới, anh ta hét trong hoảng loạn rằng cáp kẹt ở đâu?',
            '“Ở rãnh dẫn hướng! Có mảnh gỗ chêm kẹt bên dưới!”',
            'Anh ta mô tả chính sự cố vừa làm mình hoảng loạn.',
            'pass',
            { ruleId: '803-2' },
            ['The operator saw the boom lurch and dropped his radio in fright. When you reached him, where did he cry out the cable had jammed?', '“At the guide track! A wooden wedge is jammed underneath!”', 'He spoke while still startled about the very event causing his fear.'],
          ]),
          compileQuestion([
            'Hộp điện bến tàu nổ lách tách tóe lửa. Tổ trưởng bốc xếp giật mình giọng run rẩy hét lên cánh cửa nào vừa bật tung?',
            '“Cửa tủ phụ bên cạnh! Giữ lấy bảng mạch!”',
            'Lời thốt ra gắn liền với tia lửa gây hoảng sợ tức thì.',
            'pass',
            { ruleId: '803-2' },
            ['A dock junction box cracked with sparks. Startled and trembling, which panel door did the lead loader shout had blown open?', '“The side relay door! Catch the board!”', 'The remark related to the sparks while stress remained.'],
          ]),
          compileQuestion([
            'Để chứng minh Hân không khóa chốt, một tuần sau khi cơn hoảng đã tan hết, |người phụ cẩu kể lại thế nào trong bữa trưa?',
            '“Nghĩ lại thì chắc chắn Hân quên gài chốt.”',
            'Kể lại bình tĩnh sau một tuần không thỏa ngoại lệ lời khai kích động.',
            'hearsay',
            { ruleId: '803-2' },
            ['To prove Han skipped the lock, what did |the deckhand tell you at a calm lunch a week later, after the shock wore off?', '“Thinking back, Han must have left it unlatched.”', 'A calm week-later recap is not an excited utterance.'],
          ]),
          compileQuestion([
            'Công tố muốn chứng minh thùng hàng quá tải. Hãy đọc bức email riêng mà kỹ thuật viên |bình tĩnh viết hai ngày sau đó.',
            'Thư viết: “Kiểm lại thấy thùng hàng nặng hơn định mức.”',
            'Email viết bình tĩnh hai ngày sau không phải lời thốt ra lúc hoảng loạn.',
            'hearsay',
            { ruleId: '803-2' },
            ['We offer this to prove overload. Read what the technician, |calm again two days later, wrote in a private email about the load.', '“The crate looked heavier than rated weight.”', 'A composed email two days later does not qualify under 803(2).'],
          ]),
          compileQuestion([
            'Để chứng minh sáng hôm đó có người sửa sổ, hãy nhắc lại câu nói |ngoài lề về sổ sách buổi sáng mà anh bảo vệ buột miệng khi giật mình vì đèn đổ.',
            'Anh ta hét thêm: “Sáng nay có người sửa lại sổ trực!”',
            'Dù đang hoảng sợ, câu nói phải liên quan đến chính sự kiện gây hoảng sợ.',
            'hearsay',
            { ruleId: '803-2' },
            ['To prove someone altered a log that morning, repeat the |unrelated morning remark the guard blurted while startled by the falling lamp.', 'He also yelled, “Somebody rewrote the log this morning!”', 'Stress alone is not enough; the remark must relate to the falling lamp.'],
          ]),
          compileQuestion([
            'Sáng nay khi hai người bình tĩnh uống cà phê cùng nhau, |tín hiệu viên ca kia nhớ lại giờ còi hú thế nào?',
            '“Tôi nghĩ lúc đó đã qua không giờ mười lăm.”',
            'Nhớ lại bình tĩnh bên tách cà phê là lời khai gián tiếp thông thường.',
            'hearsay',
            { ruleId: '803-2' },
            ['Over coffee this morning, what did |the other signaler calmly recall about the siren time?', '“I think it was past twelve fifteen.”', 'A calm recollection over coffee is inadmissible hearsay.'],
          ]),
          compileQuestion([
            'Chị đã nộp đoạn ghi âm ca trực của mình. Công tố xin nộp thêm tệp âm thanh |vô danh không rõ nguồn này làm bản gốc, dù không ai nhận ra giọng nói.',
            'Tôi chưa từng nghe đoạn này và không nhận ra giọng ai.',
            'Không có nhân chứng nhận giọng hay dữ liệu kết nối tệp âm thanh với kênh trực.',
            'authentication',
            { ruleId: '901' },
            ['You turned in your shift recording. We also offer this |untraced audio file as the original channel tape, though nobody recognizes the voice.', 'I haven’t heard it before and don’t know the voice.', 'No witness or record links this untraced file to the shift channel.'],
          ]),
        ],
      },
      {
        id: 'clerk_log',
        exam: 'direct',
        examiner: 'prosecutor',
        witness: 'archivist',
        title: 'Phần 3 · Thủ kho hồ sơ cảng Tâm',
        rule: 'Hồ sơ mang dấu cảng vẫn có thể là bản ghép sau sự cố. <b>Nghe xem ai ghi, ghi lúc nào và có trích lời lạ không</b> (FRE 803(6), 805).',
        en: {
          title: 'III · The port archivist',
          rule: 'A port-stamped form may still be an after-the-fact reconstruction. <b>Check who wrote it, when, and any quoted layer (FRE 803(6), 805).</b>',
        },
        questions: [
          compileQuestion([
            'Ông Tâm, các sổ bảo trì được chuyển về phòng lưu trữ của ông bằng cách nào?',
            'Qua cổng bảo vệ phía nam. Mỗi ca đóng một tập giao thẳng cho tôi.',
            'Thủ kho giải thích quy trình tiếp nhận hồ sơ thường nhật.',
            'pass',
            { tutorial: true },
            ['Mr. Tam, how do maintenance logs reach your port archive?', 'Through the south gatehouse. One binder per shift, handed to me directly.', 'He can explain how records reach the archive.'],
          ]),
          compileQuestion([
            'Cuốn sổ kiểm tra tháng trước nằm ở ngăn nào khi ông tự tay lấy xuống?',
            'Ở hộp xanh tầng ba. Mã số hộp ghi mặt trong bìa.',
            'Ông mô tả vị trí tự mình lấy cuốn sổ lưu trữ.',
            'pass',
            {},
            ['Which shelf held the prior month’s binder when you pulled it down yourself?', 'In the green box on shelf three, labeled inside the lid.', 'He is describing retrieving the binder himself.'],
          ]),
          compileQuestion([
            'Ông đã xác nhận trực ban ghi ngay mỗi lượt cẩu tận mắt thấy và lưu định kỳ. Hãy đọc dòng giờ cẩu xuất phát từ sổ đêm đó.',
            'Hai ba giờ mười tám. Dòng đó chỉ ghi giờ chạy máy, không ghi lỗi.',
            'Thủ kho đã xác lập nguồn biết việc, ghi kịp thời và lưu trữ thường lệ.',
            'pass',
            { ruleId: '803-6', good: true },
            ['You confirmed attendants log every lift they witness at the time, every shift, and you file those books. Read the crane start line from that night’s log.', '23:18. That line tracks lift hours with no fault noted.', 'Knowledgeable, near-time, routine business record foundation is met.'],
          ]),
          compileQuestion([
            'Ông giữ toàn bộ phiếu giao chìa tủ điện. Ai giao chìa đều ký ngay tại chỗ và nộp cuối ngày. Hãy đọc giờ trả chìa đêm đó.',
            'Không giờ không năm. Chữ ký hơi vội nhưng khớp nét.',
            'Phiếu do người biết việc ký ngay tại thời điểm giao nhận theo lệ.',
            'pass',
            { ruleId: '803-6' },
            ['You keep the key slips. Every worker who hands over a panel key signs immediately, and slips are filed daily. Read the return time for that night.', '00:05. The signature is rushed, but matches.', 'A knowledgeable worker signed near the time as regular practice.'],
          ]),
          compileQuestion([
            'Thợ cân ghi trực tiếp số tải trọng lên sổ cân ông lưu giữ ngay khi xe qua cầu. Ông đã đối chiếu ngày. Hãy đọc dòng trọng lượng kiện hàng.',
            'Mười bốn tấn. Đúng mức tải cho phép của cẩu bến số 9.',
            'Sổ cân ghi ngay từ nguồn trực tiếp và lưu giữ định kỳ.',
            'pass',
            { ruleId: '803-6', good: true },
            ['The weighmaster enters each reading at once in the scale log you routinely keep. You checked the date. Read the crate weight line.', 'Fourteen tons. Well within Pier 9’s rated limit.', 'The foundation covers timely entry by a knowledgeable source.'],
          ]),
          compileQuestion([
            'Mỗi tối khi cắt điện cầu trục, thợ trực ghi ngay thời điểm khóa cầu dao vào sổ ông bảo quản. Hãy đọc dòng giờ ngắt điện.',
            'Không giờ mười hai phút, đúng lúc hết ca nâng.',
            'Ghi chép thường lệ do chính người khóa cầu dao thực hiện ngay lúc đó.',
            'pass',
            { ruleId: '803-6' },
            ['Each night the electrician who locks the breaker logs the time at once in the book you keep. Read the shutoff line for that evening.', 'Locked out at 00:12, right at shift close.', 'Regular near-time entry by the person who locked it.'],
          ]),
          compileQuestion([
            'Mỗi lần thay chốt hãm phanh, thợ cơ khí ghi ngay vào sổ dụng cụ lưu định kỳ. Hãy đọc mục thay chốt của ngày xảy ra sự cố.',
            'Đã thay một chốt dự phòng. Chốt cũ có vết nứt chân ren.',
            'Đủ điều kiện ngoại lệ hồ sơ nghiệp vụ thông thường.',
            'pass',
            { ruleId: '803-6' },
            ['Each time a mechanic swaps a brake pin, they note it right away in the tool log you routinely keep. Read the entry for that evening.', 'Pin replaced once. The old pin showed thread fatigue.', 'Qualified foundation for regular near-time entry.'],
          ]),
          compileQuestion([
            'Ông đã xác nhận trực ban ghi ngay sự cố khẩn cấp theo lệ. Một công nhân thấy dây cáp bung mạnh và hét lên khi còn run. Hãy đọc lời hô ghi ngay lúc đó.',
            '“Phanh trượt rồi, kéo còi ngay!”',
            'Cả hai tầng đều hợp lệ: sổ sự cố định kỳ và lời thốt ra lúc hoảng loạn.',
            'pass',
            { ruleId: '805' },
            ['You established staff routinely log emergencies on the spot. A worker saw the cable snap and yelled while still shaking. Read the shout logged right there.', '“The brake slipped! Hit the horn!”', 'Both layers qualify: routine log plus excited utterance.'],
          ]),
          compileQuestion([
            'Đêm kiểm tra ông tự dán tem niêm phong đỏ có hai gạch chéo cạnh mã số. Nhìn tem thư ký đang giơ lên, ông có nhận ra không?',
            'Nhận ra. Nét gạch dài cắt qua chữ số cuối cùng.',
            'Nhân chứng trực tiếp đánh dấu và nhận diện được đặc điểm vật chứng.',
            'pass',
            { ruleId: '901' },
            ['You placed the cracked red inspection tag yourself and drew two slashes beside its code. Can you identify the tag the clerk is holding?', 'Yes. The long slash crosses the last digit.', 'A witness with knowledge can authenticate the physical tag.'],
          ]),
          compileQuestion([
            'Công tố nộp bảng kê đóng dấu cảng này để chứng minh Hân bỏ sót bước. Ông nhận ra đây là bảng giám đốc |mới ghép lại ba tuần sau riêng cho vụ kiện này?',
            'Trên bảng ghi thiếu kiểm tra phanh, không có giờ cụ thể.',
            'Bảng lập muộn riêng để phục vụ kiện tụng không phải hồ sơ nghiệp vụ thường lệ.',
            'hearsay',
            { ruleId: '803-6' },
            ['We offer this port-stamped sheet to show Han skipped a step. You recognize it as a list the director |assembled three weeks later for this lawsuit?', 'It lists a missed brake check with no timestamp.', 'A list built later for litigation is not a routine business record.'],
          ]),
          compileQuestion([
            'Ông xác nhận đây là sổ trực gốc. Để chứng minh Hân rời vị trí, hãy đọc dòng chép nguyên văn từ |mảnh giấy vô danh của người qua đường không có nghĩa vụ báo cáo.',
            '“Thấy kỹ sư bỏ đi sớm.” Người ghi chỉ chép lại nguyên văn.',
            'Việc lưu sổ định kỳ không xóa được tầng lời khai gián tiếp của người qua đường vô danh.',
            'hearsay',
            { ruleId: '805' },
            ['You confirmed this is the original log. To prove Han left his post, read the entry copied from |an anonymous passerby who had no duty to report.', '“Saw the engineer walk off early.” The clerk copied it verbatim.', 'Routine filing does not cure the unprivileged anonymous layer under FRE 805.'],
          ]),
          compileQuestion([
            'Đây là bản lưu ông cất giữ. Để chứng minh Hân đòi tắt còi báo, công tố nộp |bản chép truy hồi từ trí nhớ mà cảng chưa từng lập theo lệ.',
            'Giấy ghi “Hân yêu cầu tắt còi” và điền lùi ngày.',
            'Bản truy hồi đột xuất không có tính thường lệ và không ghi kịp thời.',
            'hearsay',
            { ruleId: '803-6' },
            ['This is in your archive. To prove Han asked to mute the alarm, we offer a |late reconstruction from memory of a kind staff never routinely make.', 'It says “Han asked to silence the horn,” backdated to that night.', 'A one-off reconstruction from memory fails FRE 803(6).'],
          ]),
          compileQuestion([
            'Ông đã xem sổ trước và sau khi niêm phong. Để chứng minh tải vượt mức, hãy đọc |con số ghi đè chưa ký nháy sau khi số cũ bị tẩy mất.',
            'Số mới ghi hai mươi bốn tấn. Số cũ đã bị cạo trắng.',
            'Việc tẩy xóa không giải thích và không ký xác nhận khiến hồ sơ mất độ tin cậy.',
            'hearsay',
            { ruleId: '803-6' },
            ['You inspected the book before and after sealing. To prove overload, read the |replacement number where the original was erased and the change is unsigned.', 'The new ink says twenty-four tons. The old entry is gone.', 'An unexplained unsigned erasure defeats trustworthiness under 803(6)(E).'],
          ]),
          compileQuestion([
            'Để chứng minh xe nâng đỗ ở làn bốn, công tố nộp bảng đỗ xe ngoài bến, nhưng ông không giữ sổ nơi đó và |không có nhân chứng hay chứng nhận hợp lệ.',
            'Tôi chỉ thấy tờ đó trong hồ sơ tòa chứ không rõ bên đó ghi thế nào.',
            'Thiếu nhân chứng hiểu quy trình hoặc chứng nhận hợp lệ để lập căn cứ ngoại lệ.',
            'hearsay',
            { ruleId: '803-6' },
            ['We offer the off-site parking sheet to show a crane truck at bay four, but you do not keep their sheets and |we have no qualified witness or certification.', 'I’ve only seen it in the case file. I don’t know their practice.', 'No qualified custodian or certification supports the business record exception.'],
          ]),
        ],
      },
      {
        id: 'engineer',
        exam: 'direct',
        examiner: 'prosecutor',
        witness: 'analyst',
        title: 'Phần 4 · Chuyên gia giám định Châu',
        rule: '<b>Phương pháp đo chứng minh được gì? Tệp chứng cứ có nguồn xác thực không?</b> Hãy bảo vệ hồ sơ trước đoạn cắt 18A (FRE 702, 901).',
        en: {
          title: 'IV · The telemetry analyst',
          rule: '<b>What can the method prove? Is the clip authenticated?</b> Exclude unverified Exhibit 18A (FRE 702, 901).',
        },
        questions: [
          compileQuestion([
            'Bà Châu, tòa công nhận chuyên môn của bà về đồng bộ cảm biến cần cẩu. Bà đã làm bước nào đầu tiên?',
            'Tôi kiểm tra mã toàn vẹn từng tệp riêng rồi mới đối chiếu từng khung hình.',
            'Chuyên gia mô tả các bước đầu tiên trong phạm vi nhiệm vụ.',
            'pass',
            { tutorial: true },
            ['Ms. Chau, the court qualified you in crane sensor timing. What did you do first on this assignment?', 'I verified each file’s checksum separately, then stepped frame by frame.', 'She can describe the work she was engaged to perform.'],
          ]),
          compileQuestion([
            'Bà đã kiểm chuẩn đồng hồ hai cảm biến bằng dữ liệu gốc và tia lửa chụp chung. Theo phép đo lặp lại đó, hai đồng hồ lệch nhau mấy giây?',
            'Lệch năm giây, sai số không quá một khung hình.',
            'Định thời nằm trong chuyên môn, đủ dữ liệu và phương pháp đã kiểm chứng.',
            'pass',
            { ruleId: '702' },
            ['You validated timing using original continuous frames and the shared spark flash. Using that repeatable test, how far apart were the clocks?', 'Five seconds, within one frame.', 'Timing is within her scope and backed by a repeatable test.'],
          ]),
          compileQuestion([
            'Bà đã chứng minh kiểm tra khung hình phát hiện mất gói dữ liệu. Áp dụng đúng cách đó cho bản ghi gốc, luồng dữ liệu sau cú ngắt có liên tục không?',
            'Có, số thứ tự khung khớp từng giây với dấu thời gian.',
            'Áp dụng đáng tin cậy một phương pháp đã kiểm chuẩn trong phạm vi chuyên môn.',
            'pass',
            { ruleId: '702' },
            ['You established your validated check detects dropped frames. Applying it the same way to the original, was the stream continuous after shutoff?', 'Yes. Frame indices match every timestamp.', 'A validated method reliably applied within scope.'],
          ]),
          compileQuestion([
            'Bà đã thử đầu đọc thẻ tại hiện trường, tự xuất dữ liệu lúc nửa đêm và ghi mã kiểm tra. Tệp này có khớp bản đã nộp cho thư ký không?',
            'Khớp hoàn toàn cả mã xuất lẫn giá trị kiểm tra.',
            'Nhận diện trực tiếp và quy trình hệ thống đã kiểm chứng giúp xác thực chứng cứ.',
            'pass',
            { ruleId: '901' },
            ['You tested the reader on site, exported its midnight log yourself, and noted the checksum. Does this file match what you gave the clerk?', 'Yes. Both export ID and checksum match.', 'Personal verification and tested system output authenticate the file.'],
          ]),
          compileQuestion([
            'Dùng đúng quy trình đã kiểm chuẩn, sai số thời gian đo được có thể đẩy thời điểm khóa chốt và cú rơi vào cùng khung hình không?',
            'Không. Tính cả biên sai số vẫn cách nhau mười bốn khung hình.',
            'Bà áp dụng khoảng sai số đã kiểm chuẩn vào dữ liệu vụ án.',
            'pass',
            { ruleId: '702' },
            ['Using the timing method you validated, could the measured error put the lock shutoff and the drop in the same frame?', 'No. Even at the margin, fourteen frames separate them.', 'She can apply the validated error margin to these logs.'],
          ]),
          compileQuestion([
            'Tạm gác phần mềm sang một bên. Bà đã trực tiếp kiểm tra vị trí gắn camera tại bến. Nhãn dán ngay dưới ống kính ghi mã số mấy?',
            'Bến Chín Đông. Chữ trắng nền xanh, có vết xước góc phải.',
            'Bà trực tiếp quan sát nhãn vị trí camera tại hiện trường.',
            'pass',
            {},
            ['Set the software aside. You inspected the camera mount on site. What code was printed on the sticker below the lens?', 'Pier Nine East, white on blue, with a scratch on the corner.', 'She personally checked the camera sticker on site.'],
          ]),
          compileQuestion([
            'Bà biết tỉ lệ ảnh, nhưng công tố cần trọng lượng chính xác. Chỉ từ một khung hình méo |không có thước đo hay số liệu thực, hãy nêu số tấn của kiện hàng.',
            'Nếu buộc phải đoán, tôi ước khoảng hai mươi hai tấn.',
            'Không đủ dữ liệu thực tế hoặc phương pháp tin cậy để tính trọng lượng.',
            'expert',
            { ruleId: '702' },
            ['You know the image scale, yet we need an exact weight. From one distorted frame |with no scale or measurements, give the jury the exact tonnage.', 'If forced to guess, maybe twenty-two tons.', 'The weight estimate lacks sufficient data and a reliable method.'],
          ]),
          compileQuestion([
            'Bà thấy người đi qua góc trái ảnh. Là chuyên gia định thời và |không có chuyên môn nhận dạng dáng đi, hãy khẳng định người đó là Hân.',
            'Nhìn bước đi thấy hơi giống cậu ấy.',
            'Chuyên môn định thời không đủ tư cách để giám định nhận dạng dáng đi.',
            'expert',
            { ruleId: '702' },
            ['You saw someone cross the left frame. As a timing specialist |with no gait training or comparison, identify that person as Han from two steps.', 'The stride feels somewhat like his.', 'Timing credentials do not qualify her for gait identification.'],
          ]),
          compileQuestion([
            'Phương pháp ước lượng tốc độ của bà chỉ kiểm chuẩn trên video gốc. Hãy áp thẳng tham số đó |chưa hề kiểm nghiệm sang bản nén độ phân giải thấp để báo tốc độ rơi.',
            'Tôi chạy tham số được, nhưng không bảo đảm đúng trên bản nén.',
            'Phương pháp đã thử trên bản gốc vẫn phải kiểm chứng khả năng áp dụng cho bản nén.',
            'expert',
            { ruleId: '702' },
            ['Your speed method was validated only on raw video. Apply those same settings |without any further validation to this low-res transcode and report the drop speed.', 'I can run the numbers, though I can’t confirm they hold on a transcode.', 'A tested method still requires reliable application to the offered clip.'],
          ]),
          compileQuestion([
            'Ánh đèn chói che khuất mặt trong ảnh gốc. Hãy dùng khuôn mặt do |mô hình dựng ảnh chưa kiểm chuẩn tự vẽ ra để xác nhận đó là Hân.',
            'Mặt do AI dựng lên giống Hân, nhưng ảnh gốc không hề có chi tiết đó.',
            'Chi tiết tự vẽ ra không thay thế dữ liệu gốc và thiếu phương pháp tin cậy.',
            'expert',
            { ruleId: '702' },
            ['Glare hides the face in the original. Use the face invented by an |unvalidated AI upscaler to identify that figure as Han.', 'The generated face looks like him, but those details aren’t in the raw frame.', 'Invented pixels provide neither sufficient data nor a reliable method.'],
          ]),
          compileQuestion([
            'Ảnh phim kia từ kho lưu trữ. Công tố nộp thêm tấm ảnh tĩnh này là cổng bến số 9 đêm đó, dù |không có nhân chứng nhận diện hay chứng cứ nguồn gốc.',
            'Góc trái mờ hết biển tên bến, tôi không biết chụp ở đâu.',
            'Thiếu chứng cứ liên kết tấm ảnh với đúng địa điểm và thời gian tuyên bố.',
            'authentication',
            { ruleId: '901' },
            ['That film photo came from the archive. We also offer this still as Pier 9 that night, though |no witness identifies it and we have no source proof.', 'Even the pier sign is blurred. I don’t know where this was taken.', 'No evidentiary link connects the still to the claimed place and night.'],
          ]),
          compileQuestion([
            'Bản gốc của thư ký có nhật ký xuất dữ liệu. Công tố xin thay bằng đoạn clip khác chỉ có |mỗi tên tệp, không ai biết ai xuất từ máy nào.',
            'Chỉ nhìn tên tệp thì tôi không thể xác nhận nó thuộc camera đó.',
            'Tên tệp đơn thuần không đủ xác thực nguồn gốc đoạn video.',
            'authentication',
            { ruleId: '901' },
            ['The clerk’s original has an export log. We offer this alternate clip as the same camera’s video, with |only a filename and no evidence of who exported it.', 'A filename alone doesn’t prove it came from that camera.', 'A bare filename does not authenticate the clip under FRE 901.'],
          ]),
          compileQuestion([
            'Chứng cứ 18A. Công tố xin phát đoạn cắt ẩn danh đăng trên mạng làm video gốc cẩu bến 9 đêm đó. |Không có nhân chứng hay nhật ký hệ thống nối với camera này.',
            'Hân đứng cạnh bảng điện, còn cụm tời phanh và chốt móc bị cắt khỏi khung hình.',
            'Đoạn cắt ẩn danh thiếu căn cứ xác thực nguồn gốc và bản gốc như tuyên bố.',
            'authentication',
            { ruleId: '901', fixed: true, record: true },
            ['Exhibit eighteen-A. We move to play an anonymously posted crop as the original crane video that night. |No witness or system log links it to that camera.', 'Han stands by the panel, while the crop hides the brake drum and hook pin.', 'The anonymous crop lacks authentication for its claimed source.'],
          ]),
          compileQuestion([
            'Theo đúng phạm vi chứng cứ đã được tòa đưa vào hồ sơ, bà nhìn thấy gì trong đoạn video được phép trình chiếu?',
            '',
            'Nhân chứng mô tả đúng chứng cứ trong phạm vi phán quyết của tòa.',
            'pass',
            { fixed: true, readRecord: true },
            ['Within the scope the court admitted, describe what is visible in the video now in the jury’s record.', '', 'The witness describes the exhibit within the court’s ruling.'],
          ]),
        ],
      },
    ],
  };

  const CASES = [CASE_ONE, CASE_TWO];
  const DIFF = {
    easy: { window: 5, cps: 0.13 },
    normal: { window: 3.5, cps: 0.11 },
    hard: { window: 2, cps: 0.085 },
  };
  const TIERS = Object.keys(DIFF);
  const SCORE = { sustained: 4, perfect: 1, wrongReason: -5, objectProper: -4, missed: -6, passed: 1, goodAnswer: 3 };
  const START = 20;
  const practiceLead = 15;
  const waitSeconds = 2;

  const PRACTICE_GROUNDS = {
    'pharmacy-ledger': ['leading', 'hearsay'],
    'harbor-crane': ['character', 'hearsay'],
  };

  const actionIds = ['arm', 'wait', 'pass', 'leading', 'hearsay', 'relevance', 'speculation', 'character', 'expert', 'authentication'];
  const pharmacyRules = { leading: 'K1', hearsay: 'K2', relevance: 'K3', speculation: 'K4' };
  const harborRules = { '404b': 'K5', '803-2': 'K6', '803-6': 'K7', '805': 'K8', '702': 'K9', '901': 'K10' };

  function reasonsFor(trial, actIndex = 0) {
    if (trial.id === CASE_TWO.id) return ADVANCED_REASONS;
    const { speculation, ...opening } = REASONS;
    return actIndex < 2 ? opening : REASONS;
  }

  function mulberry32(seed) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let n = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      n ^= n + Math.imul(n ^ (n >>> 7), 61 | n);
      return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
    };
  }

  function localizedTrial(trial, lang) {
    if (lang !== 'en') return trial;
    const { title, pitch, defendant } = trial.en;
    return {
      ...trial,
      title,
      pitch,
      defendant,
      acts: trial.acts.map((act) => ({
        ...act,
        title: act.en.title,
        rule: act.en.rule,
        questions: act.questions.map((question) => ({
          ...question,
          ...question.en,
        })),
      })),
    };
  }

  function order(trial, seed) {
    const random = mulberry32(seed);
    return trial.acts.map(({ questions }) => {
      const rest = questions.slice(1).filter((question) => !question.fixed);
      for (let i = rest.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [rest[i], rest[j]] = [rest[j], rest[i]];
      }
      return [questions[0], ...rest, ...questions.filter((question) => question.fixed)];
    });
  }

  function judge(question, action, revealed = Infinity, perfect = false) {
    if (action === 'pass') {
      return question.answer === 'pass'
        ? { kind: 'passed', jury: SCORE.passed + (question.good ? SCORE.goodAnswer : 0), patience: 0 }
        : { kind: 'missed', jury: SCORE.missed, patience: 0 };
    }
    if (question.answer === 'pass') return { kind: 'objectProper', jury: SCORE.objectProper, patience: -1 };
    if (revealed <= question.trigger) return { kind: 'early', jury: SCORE.objectProper, patience: -1 };
    if (action === question.answer) return { kind: 'sustained', jury: SCORE.sustained + (perfect ? SCORE.perfect : 0), patience: 0, perfect };
    return { kind: 'wrongReason', jury: SCORE.wrongReason, patience: -1 };
  }

  function resolve(state, question, action, revealed, perfect) {
    const ruling = judge(question, action, revealed, perfect);
    if (question.readRecord && state.record === 'full' && ruling.kind === 'passed') ruling.jury += SCORE.goodAnswer;
    state.jury = Math.max(0, state.jury + ruling.jury);
    state.patience = Math.max(state.a === 0 ? 1 : 0, state.patience + ruling.patience);
    if (question.record) state.record = ruling.kind === 'sustained' ? 'full' : 'crop';
    return ruling;
  }

  function recordText(record, lang) {
    return JURY_RECORD[record]?.[lang === 'en' ? 'en' : 'vi'];
  }

  function verdictOf(trial, jury, patience) {
    if (patience <= 0) return 'contempt';
    if (jury >= trial.thresholds.acquit) return 'acquit';
    if (jury >= trial.thresholds.hung) return 'hung';
    return 'guilty';
  }

  function startQuestion(state, question, tier, now) {
    state.phase = 'ask';
    state.shown = 0;
    state.qStart = now;
    state.decideLen = question.tutorial ? 99 : tier.window;
    state.decideStart = 0;
    state.armedAt = 0;
    state.prevPhase = '';
  }

  function revealQuestion(state, tier, _lang, count, now) {
    const interval = tier.cps * 2.2;
    state.shown = Math.max(state.shown, Math.min(count, Math.floor((now - state.qStart) / interval)));
  }

  function openDecision(state, question, tier, now) {
    state.phase = 'decide';
    state.decideStart = now;
    const { answer } = question;
    if (answer === 'pass' || state.seenReason.includes(answer)) return false;
    state.seenReason.push(answer);
    state.decideLen = tier.window * 2;
    return true;
  }

  function armObjection(state, now) {
    state.prevPhase = state.phase;
    state.armedAt = now;
    state.phase = 'armedWait';
  }

  function timedOut(state, now) {
    if (state.phase === 'decide' && now - state.decideStart >= state.decideLen) return 'pass';
    if (state.phase === 'armedWait' && now - state.armedAt > 1.5) return 'noground';
    return null;
  }

  function callTiming(state, action) {
    const during = state.phase === 'ask' || (state.phase === 'armedWait' && state.prevPhase === 'ask');
    return { revealed: during ? state.shown : Infinity, perfect: during && action !== 'pass' };
  }

  function nextQuestion(state, lengths) {
    if (state.patience <= 0) return false;
    if (++state.i < lengths[state.a]) return true;
    state.i = 0;
    return ++state.a < lengths.length;
  }

  const trialById = Object.fromEntries(CASES.map((trial) => [trial.id, trial]));
  const english = Object.fromEntries(CASES.map((trial) => [trial.id, localizedTrial(trial, 'en')]));

  function actOf(S) { return english[S.caseId].acts[S.a]; }
  function currentQuestion(S) { return actOf(S)?.questions[S.order[S.a][S.i]]; }
  function tierOf(S) { return DIFF[S.tier]; }

  function start(S) {
    const tier = tierOf(S);
    startQuestion(S, currentQuestion(S), tier, 0);
    S.decideLen = tier.window;
    S.elapsed = 0;
  }

  function docketOrder(trial, seed, practice) {
    const questions = order(trial, seed);
    if (!practice) return questions;
    const [opening, ...rest] = questions[0];
    const proper = rest.find((question) => question.answer === 'pass' && !question.good);
    const grounds = PRACTICE_GROUNDS[trial.id];
    const improper = rest.filter((question) => grounds.includes(question.answer)).slice(0, 3);
    return [[opening, ...rest.filter((question) => question === proper || improper.includes(question))]];
  }

  function newHearing(seed, caseId, tier, docket = null) {
    const trial = trialById[caseId];
    const S = {
      caseId,
      tier,
      docket,
      order: docketOrder(trial, seed, tier === 'easy').map((questions, a) =>
        questions.map((question) => trial.acts[a].questions.indexOf(question))),
      a: 0,
      i: 0,
      jury: tier === 'easy' ? trial.thresholds.acquit + practiceLead : START,
      patience: 5,
      record: null,
      calls: [],
      reward: 0,
      verdict: null,
    };
    start(S);
    return S;
  }

  function actions(S) {
    if (S.verdict) return [];
    const wait = { id: 'wait', idle: true };
    if (S.phase === 'ask') {
      if (S.tier !== 'hard') return [{ id: 'pass', idle: true }];
      if (!S.shown) return [wait];
    }
    const available = S.tier === 'easy' ? PRACTICE_GROUNDS[S.caseId] : Object.keys(reasonsFor(trialById[S.caseId], S.a));
    const grounds = available.map((id) => ({ id, type: 'objection' }));
    if (S.phase === 'decide') grounds.push({ id: 'pass' });
    if (S.tier === 'hard' && S.phase !== 'armedWait') grounds.push({ id: 'arm' });
    return [...grounds, wait];
  }

  function finishCall(S, question, action) {
    const { revealed, perfect } = callTiming(S, action);
    const ruling = resolve(S, question, action, revealed, perfect);
    S.reward = ruling.jury;
    S.calls.push({ a: S.a, i: S.i, action, kind: ruling.kind, perfect: !!ruling.perfect });
    if (nextQuestion(S, S.order.map(({ length }) => length))) start(S);
    else {
      S.verdict = verdictOf(trialById[S.caseId], S.jury, S.patience);
      S.phase = 'end';
      const next = S.docket && S.verdict === 'acquit' ? CASES[S.docket.length + 1] : null;
      if (next) {
        const { turn, reward } = S;
        Object.assign(
          S,
          newHearing(S.seed, next.id, S.tier, [...S.docket, { caseId: S.caseId, verdict: S.verdict, jury: S.jury }]),
          { turn, reward },
        );
      }
    }
  }

  function beginDecision(S) {
    S.phase = 'decide';
    S.decideStart = S.elapsed;
  }

  function apply(S, { id }) {
    S.reward = 0;
    const question = currentQuestion(S);
    const tier = tierOf(S);
    if (id === 'arm') return armObjection(S, S.elapsed);
    if (id === 'pass' && S.phase === 'ask') {
      S.shown = revealUnits(question.text).length;
      beginDecision(S);
      return;
    }
    if (id !== 'wait') return finishCall(S, question, id);
    S.elapsed += waitSeconds;
    if (S.phase === 'ask') {
      const count = revealUnits(question.text).length;
      revealQuestion(S, tier, 'en', count, S.elapsed);
      if (S.shown === count) beginDecision(S);
    }
    const expired = timedOut(S, S.elapsed);
    if (expired) finishCall(S, question, expired);
  }

  function questionFeatures(text) {
    return {
      tagEnding: /(?:right|correct|didn.t you|aren.t you|wasn.t it|were you)\?$/i.test(text),
      reportedSpeech: /\b(?:said|told|tell|mention|wrote|recall|recalled|claim|report|account|heard)\b/i.test(text),
      inference: /\b(?:guess|think|believe|conclude|opinion|assume|estimate|forced to guess)\b/i.test(text),
      purpose: /\b(?:only|solely|because|purpose|to show|to infer|to prove)\b/i.test(text),
      timing: /\b(?:before|after|during|while|minutes|hours|later|night|morning|days|week)\b/i.test(text),
      records: /\b(?:record|records|log|ledger|sheet|book|slip|clip|audio|video|file|still|email)\b/i.test(text),
      verification: /\b(?:qualified|trained|training|validated|measurements?|method|identif\w*|checksum|source|original)\b/i.test(text),
      missingBasis: /\b(?:no|without|unverified|untraced|anonymous|unvalidated|unsigned|unrelated|filename|blurred)\b/i.test(text),
    };
  }

  function observe(S) {
    const act = S.verdict ? null : actOf(S);
    const question = act ? currentQuestion(S) : null;
    const text = question ? revealUnits(question.text).slice(0, S.shown).join('') : '';
    const legal = new Set(actions(S).map(({ id }) => id));
    return {
      taskId: S.caseId,
      act: act?.id ?? 'end',
      examination: act?.exam ?? 'none',
      phase: S.phase,
      question: text,
      questionFeatures: questionFeatures(text),
      actionMask: actionIds.map((id) => legal.has(id)),
      practice: S.tier === 'easy',
      secondsLeft: S.phase === 'decide'
        ? Math.max(0, S.decideLen - (S.elapsed - S.decideStart))
        : S.phase === 'armedWait'
          ? Math.max(0, 1.5 - (S.elapsed - S.armedAt))
          : 0,
      jury: S.jury,
      patience: S.patience,
      record: S.record ?? 'none',
    };
  }

  function counterfactual(S) {
    const orderRows = S.order.map((indices, a) => {
      const firstHidden = a < S.a ? indices.length : a === S.a ? S.i + 1 : 1;
      const count = indices.filter((index) => english[S.caseId].acts[a].questions[index].fixed).length;
      const end = indices.length - count;
      if (end - firstHidden < 2) return indices.slice();
      return [...indices.slice(0, firstHidden), ...indices.slice(firstHidden, end).reverse(), ...indices.slice(end)];
    });
    const variants = [{ ...S, order: orderRows }];
    const indices = S.order[S.a];
    if (
      S.phase === 'ask' && S.shown === 0 && S.i > 0 && S.i + 1 < indices.length &&
      !indices.slice(S.i, S.i + 2).some((index) => actOf(S).questions[index].fixed)
    ) {
      const swapped = indices.slice();
      [swapped[S.i], swapped[S.i + 1]] = [swapped[S.i + 1], swapped[S.i]];
      variants.push({ ...S, order: S.order.map((row, a) => (a === S.a ? swapped : row)) });
    }
    return variants;
  }

  function tags(S, { id }) {
    if (S.verdict || id === 'arm') return [];
    const action = id === 'wait' ? timedOut(S, S.elapsed + waitSeconds) : id;
    if (!action || (action === 'pass' && S.phase === 'ask')) return [];
    const question = currentQuestion(S);
    const leadingOnCross = actOf(S).exam === 'cross' && question.answer === 'pass';
    const key = harborRules[question.ruleId] ?? pharmacyRules[question.answer] ?? (leadingOnCross ? 'K1' : null);
    if (!key) return [];
    const { revealed } = callTiming(S, action);
    return [key + (action === question.answer && (action === 'pass' || revealed > question.trigger) ? ':follow' : ':violate')];
  }

  function liveSnapshot(S, lang = 'vi', extra = {}) {
    const loc = localizedTrial(trialById[S.caseId], lang);
    const act = S.verdict ? null : loc.acts[S.a];
    const question = act ? act.questions[S.order[S.a][S.i]] : null;
    const lastCall = S.calls.at(-1) ?? null;
    const secondsLeft = S.phase === 'decide'
      ? Math.max(0, S.decideLen - (S.elapsed - S.decideStart))
      : S.phase === 'armedWait'
        ? Math.max(0, 1.5 - (S.elapsed - S.armedAt))
        : 0;
    return {
      phase: S.phase,
      jury: S.jury,
      patience: S.patience,
      act: act?.id ?? 'end',
      actIndex: S.a,
      totalActs: loc.acts.length,
      actTitle: act?.title ?? '',
      examination: act?.exam ?? 'none',
      witness: act?.witness ?? null,
      speaker: S.verdict ? 'judge' : S.phase === 'ask' ? 'prosecutor' : 'player',
      question: question ? question.text : '',
      questionIndex: S.i,
      totalQuestions: S.order[S.a]?.length ?? 0,
      secondsLeft,
      rulingBanner: lastCall ? lastCall.kind : null,
      caseId: S.caseId,
      caseTitle: loc.title,
      record: S.record ?? 'none',
      verdict: S.verdict,
      ...extra,
    };
  }

  const rules = {
    init: (seed) => newHearing(seed, CASES[0].id, 'normal', []),
    actions,
    apply,
    tags,
    status: (S) => (S.verdict === 'acquit' ? 'won' : S.verdict ? 'lost' : 'playing'),
    progress: (S) => {
      const own = Math.min(1, S.jury / trialById[S.caseId].thresholds.acquit);
      return S.docket ? (S.docket.length + own) / CASES.length : own;
    },
    phase: (S) => (S.verdict ? 'end' : actOf(S).id),
    liveSnapshot,
    env: {
      observe,
      reward: (S) => S.reward,
      task: ({ difficulty, scenario }) => ({ caseId: scenario ?? CASES[0].id, tier: TIERS[difficulty] }),
      setup: (S, { spec }) => Object.assign(S, newHearing(S.seed, spec.caseId, spec.tier)),
      verify: (S) => ({
        success: S.verdict === 'acquit',
        outcome: S.verdict === 'acquit' ? 'won' : S.verdict === 'hung' ? 'draw' : 'lost',
        score: S.jury,
        metrics: { verdict: S.verdict, patience: S.patience, calls: S.calls.length, record: S.record },
      }),
      counterfactual,
    },
  };

  window.GAME_RULES = rules;
  window.SustainedHearing = {
    CASES,
    DIFF,
    TIERS,
    SCORE,
    START,
    RULES,
    REASONS,
    ADVANCED_REASONS,
    PRACTICE_GROUNDS,
    JURY_RECORD,
    actionIds,
    localizedTrial,
    order,
    reasonsFor,
    recordText,
    resolve,
    judge,
    verdictOf,
    armObjection,
    callTiming,
    nextQuestion,
    openDecision,
    revealQuestion,
    revealUnits,
    startQuestion,
    timedOut,
    liveSnapshot,
  };

  // --- Multiplayer Engine (1v1 Duel & 2-4 Player Party) ---
  const MODES = ['solo', 'duel', 'party'];
  const DUEL_SCORE = {
    p2Sustained: 4,
    p2Perfect: 1,
    p2Passed: 2,
    p2GoodBonus: 2,
    p1MissedTrap: 5,
    p1Overruled: 4,
  };
  const PARTY_SCORE = {
    sustained: 4,
    perfect: 1,
    streakBonus: 1,
    passed: 2,
    goodBonus: 2,
    missed: 0,
    overruled: -2,
  };

  function nextRand(S) {
    S._rng = (S._rng + 0x6d2b79f5) | 0;
    let n = Math.imul(S._rng ^ (S._rng >>> 15), 1 | S._rng);
    n ^= n + Math.imul(n ^ (n >>> 7), 61 | n);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  }

  function shuffleWith(list, rngFn) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rngFn() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function safeCase(caseId) {
    return trialById[caseId] ?? CASES[0];
  }

  function safeTier(tier) {
    return Object.hasOwn(DIFF, tier) ? tier : 'normal';
  }

  function reasonsForAct(caseId, actIndex = 0) {
    return reasonsFor(safeCase(caseId), actIndex);
  }

  function cleanPlayerName(raw, fallback) {
    const trimmed = String(raw ?? '').trim().replace(/\s+/g, ' ');
    return trimmed ? trimmed.slice(0, 24) : fallback;
  }

  function groundLabel(ground, lang) {
    if (ground === 'pass') return lang === 'en' ? 'Proper' : 'Hợp lệ';
    const labels = {
      vi: {
        leading: 'Câu hỏi mớm ý',
        hearsay: 'Lời khai gián tiếp',
        relevance: 'Không liên quan',
        speculation: 'Suy đoán',
        character: 'Quy chụp tính cách',
        expert: 'Vượt phạm vi chuyên gia',
        authentication: 'Chưa xác thực chứng cứ',
      },
      en: {
        leading: 'Leading',
        hearsay: 'Hearsay',
        relevance: 'Relevance',
        speculation: 'Speculation',
        character: 'Propensity',
        expert: 'Expert scope',
        authentication: 'Unverified exhibit',
      },
    };
    return (lang === 'en' ? labels.en : labels.vi)[ground] ?? ground;
  }

  function buildDuelCandidateIndices(duel, actIndex) {
    const trial = safeCase(duel.caseId);
    const act = trial.acts[actIndex];
    const allIndices = act.questions
      .map((q, qi) => ({ q, qi }))
      .filter(({ q }) => !q.readRecord);
    const unused = allIndices.filter(({ qi }) => !duel.usedKeys.includes(`${actIndex}:${qi}`));
    const pool = unused.length >= 3 ? unused : allIndices;

    const properPool = shuffleWith(pool.filter(({ q }) => q.answer === 'pass'), () => nextRand(duel));
    const trapPool = shuffleWith(pool.filter(({ q }) => q.answer !== 'pass'), () => nextRand(duel));

    // Aim for 3 distinct candidates mixing proper & trap questions; prefer diverse trap grounds.
    const picked = [];
    const pickTrapDistinct = () => {
      const usedGrounds = new Set(picked.map((x) => x.q.answer));
      const distinct = trapPool.find((x) => !picked.includes(x) && !usedGrounds.has(x.q.answer));
      return distinct ?? trapPool.find((x) => !picked.includes(x));
    };
    const pickProper = () => properPool.find((x) => !picked.includes(x));

    const preferTwoTraps = nextRand(duel) < 0.6;
    if (preferTwoTraps) {
      const p1 = pickProper();
      if (p1) picked.push(p1);
      const t1 = pickTrapDistinct();
      if (t1) picked.push(t1);
      const t2 = pickTrapDistinct();
      if (t2) picked.push(t2);
    } else {
      const p1 = pickProper();
      if (p1) picked.push(p1);
      const t1 = pickTrapDistinct();
      if (t1) picked.push(t1);
      const p2 = pickProper();
      if (p2) picked.push(p2);
    }
    for (const item of shuffleWith(pool, () => nextRand(duel))) {
      if (picked.length >= 3) break;
      if (!picked.includes(item)) picked.push(item);
    }
    return shuffleWith(picked.slice(0, 3), () => nextRand(duel)).map(({ qi }) => qi);
  }

  function buildDuelRoundPlan(caseId, roundsPerAct) {
    const trial = safeCase(caseId);
    const perAct = Math.max(1, Math.min(4, Number(roundsPerAct) || 2));
    const plan = [];
    for (let a = 0; a < trial.acts.length; a++) {
      for (let r = 0; r < perAct; r++) plan.push(a);
    }
    return plan;
  }

  function createDuel(options = {}) {
    const caseId = safeCase(options.caseId).id;
    const tier = safeTier(options.tier);
    const lang = options.lang === 'en' ? 'en' : 'vi';
    const seed = (Number(options.seed) || 1) >>> 0 || 1;
    const plan = buildDuelRoundPlan(caseId, options.roundsPerAct);
    const duel = {
      mode: 'duel',
      _rng: Math.imul(seed, 2654435761) >>> 0 || 1,
      seed,
      caseId,
      tier,
      plan,
      roundIndex: 0,
      phase: 'p1Pick',
      usedKeys: [],
      candidateIndices: [],
      selectedQuestionIndex: null,
      shown: 0,
      qStart: 0,
      decideStart: 0,
      decideLen: DIFF[tier].window,
      armedAt: 0,
      prevPhase: '',
      seenReason: [],
      elapsed: 0,
      p1: {
        name: cleanPlayerName(options.p1Name, lang === 'en' ? 'Prosecutor (P1)' : 'Công tố (P1)'),
        score: 0,
        trapsSprung: 0,
        baitsWon: 0,
        streak: 0,
        bestStreak: 0,
      },
      p2: {
        name: cleanPlayerName(options.p2Name, lang === 'en' ? 'Defense (P2)' : 'Luật sư (P2)'),
        score: 0,
        sustained: 0,
        perfect: 0,
        passed: 0,
        missed: 0,
        overruled: 0,
        streak: 0,
        bestStreak: 0,
        patience: 5,
      },
      history: [],
      lastRuling: null,
      winner: null,
      winReason: null,
    };
    duel.candidateIndices = buildDuelCandidateIndices(duel, duel.plan[0]);
    return duel;
  }

  function duelActIndex(duel) {
    return duel.plan[duel.roundIndex] ?? 0;
  }

  function duelRawQuestion(duel) {
    if (duel.selectedQuestionIndex == null) return null;
    return safeCase(duel.caseId).acts[duelActIndex(duel)]?.questions[duel.selectedQuestionIndex] ?? null;
  }

  function duelLocalizedQuestion(duel, lang = 'vi', questionIndex = duel.selectedQuestionIndex) {
    if (questionIndex == null) return null;
    const loc = localizedTrial(safeCase(duel.caseId), lang);
    return loc.acts[duelActIndex(duel)]?.questions[questionIndex] ?? null;
  }

  function getDuelCandidates(duel, lang = 'vi') {
    if (!duel || duel.phase !== 'p1Pick') return [];
    const loc = localizedTrial(safeCase(duel.caseId), lang);
    const a = duelActIndex(duel);
    return duel.candidateIndices.map((qi, slotIndex) => {
      const q = loc.acts[a].questions[qi];
      const isTrap = q.answer !== 'pass';
      const cite = q.ruleId && RULES[q.ruleId] ? RULES[q.ruleId].citation : '';
      const label = groundLabel(q.answer, lang);
      const hint = !isTrap
        ? (lang === 'en' ? 'Proper — bait P2 into a false objection' : 'Hợp lệ — bẫy P2 phản đối nhầm')
        : (lang === 'en' ? `Trap: ${label}${cite ? ` (${cite})` : ''}` : `Bẫy: ${label}${cite ? ` (${cite})` : ''}`);
      return {
        slotIndex,
        questionIndex: qi,
        text: q.text,
        isTrap,
        ground: q.answer,
        ruleId: q.ruleId ?? null,
        citation: cite,
        hint,
      };
    });
  }

  function pickDuelQuestion(duel, slotIndex) {
    if (!duel || duel.phase !== 'p1Pick') return { ok: false };
    const idx = Number(slotIndex);
    if (!Number.isInteger(idx) || idx < 0 || idx >= duel.candidateIndices.length) return { ok: false };
    const qi = duel.candidateIndices[idx];
    const a = duelActIndex(duel);
    duel.selectedQuestionIndex = qi;
    const key = `${a}:${qi}`;
    if (!duel.usedKeys.includes(key)) duel.usedKeys.push(key);
    duel.phase = 'handoff';
    duel.lastRuling = null;
    const act = safeCase(duel.caseId).acts[a];
    return {
      ok: true,
      phase: duel.phase,
      actIndex: a,
      witness: act.witness,
      round: duel.roundIndex + 1,
      totalRounds: duel.plan.length,
    };
  }

  function confirmDuelHandoff(duel, now = 0, lang = 'vi') {
    if (!duel || duel.phase !== 'handoff') return { ok: false };
    const q = duelLocalizedQuestion(duel, lang);
    if (!q) return { ok: false };
    const tier = DIFF[duel.tier];
    startQuestion(duel, { tutorial: false }, tier, now);
    duel.decideLen = tier.window;
    duel.elapsed = now;
    const act = safeCase(duel.caseId).acts[duelActIndex(duel)];
    return {
      ok: true,
      phase: duel.phase,
      questionText: q.text,
      units: revealUnits(q.text),
      witness: act.witness,
      actIndex: duelActIndex(duel),
      examination: act.exam,
    };
  }

  function revealDuelQuestion(duel, lang = 'vi', unitCount, now) {
    if (!duel || duel.phase !== 'ask') return 0;
    duel.elapsed = now;
    revealQuestion(duel, DIFF[duel.tier], lang, unitCount, now);
    return duel.shown;
  }

  function openDuelDecision(duel, now) {
    if (!duel) return false;
    duel.elapsed = now;
    duel.phase = 'decide';
    duel.decideStart = now;
    // Keep constant reaction window in Duel so timer length never leaks trap vs proper.
    duel.decideLen = DIFF[duel.tier].window;
    return false;
  }

  function armDuelObjection(duel, now) {
    if (!duel || (duel.phase !== 'ask' && duel.phase !== 'decide')) return false;
    duel.elapsed = now;
    armObjection(duel, now);
    return true;
  }

  function duelTimedOut(duel, now) {
    if (!duel) return null;
    duel.elapsed = now;
    return timedOut(duel, now);
  }

  function resolveDuelCall(duel, action, now = duel.elapsed ?? 0, lang = 'vi') {
    if (!duel || !['ask', 'decide', 'armedWait'].includes(duel.phase)) return { ok: false };
    duel.elapsed = now;
    const rawQ = duelRawQuestion(duel);
    const locQ = duelLocalizedQuestion(duel, lang);
    if (!rawQ || !locQ) return { ok: false };

    const { revealed, perfect } = callTiming(duel, action);
    const ruling = judge(rawQ, action, revealed, perfect);

    let p1Delta = 0;
    let p2Delta = 0;
    let patienceDelta = 0;

    if (ruling.kind === 'sustained') {
      p2Delta = DUEL_SCORE.p2Sustained + (ruling.perfect ? DUEL_SCORE.p2Perfect : 0);
      duel.p2.sustained += 1;
      if (ruling.perfect) duel.p2.perfect += 1;
      duel.p2.streak += 1;
      duel.p2.bestStreak = Math.max(duel.p2.bestStreak, duel.p2.streak);
      duel.p1.streak = 0;
    } else if (ruling.kind === 'passed') {
      p2Delta = DUEL_SCORE.p2Passed + (rawQ.good ? DUEL_SCORE.p2GoodBonus : 0);
      duel.p2.passed += 1;
      duel.p2.streak += 1;
      duel.p2.bestStreak = Math.max(duel.p2.bestStreak, duel.p2.streak);
      duel.p1.streak = 0;
    } else if (ruling.kind === 'missed') {
      p1Delta = DUEL_SCORE.p1MissedTrap;
      duel.p1.trapsSprung += 1;
      duel.p1.streak += 1;
      duel.p1.bestStreak = Math.max(duel.p1.bestStreak, duel.p1.streak);
      duel.p2.missed += 1;
      duel.p2.streak = 0;
    } else {
      // wrongReason, early, or objectProper (including noground timeout)
      p1Delta = DUEL_SCORE.p1Overruled;
      duel.p1.baitsWon += 1;
      duel.p1.streak += 1;
      duel.p1.bestStreak = Math.max(duel.p1.bestStreak, duel.p1.streak);
      duel.p2.overruled += 1;
      duel.p2.streak = 0;
      patienceDelta = -1;
      duel.p2.patience = Math.max(0, duel.p2.patience - 1);
    }

    duel.p1.score += p1Delta;
    duel.p2.score += p2Delta;
    duel.phase = 'ruling';

    const cite = rawQ.ruleId && RULES[rawQ.ruleId] ? RULES[rawQ.ruleId].citation : '';
    const entry = {
      round: duel.roundIndex + 1,
      actIndex: duelActIndex(duel),
      questionIndex: duel.selectedQuestionIndex,
      action,
      kind: ruling.kind,
      perfect: Boolean(ruling.perfect),
      p1Delta,
      p2Delta,
      patienceDelta,
      answer: rawQ.answer,
      ruleId: rawQ.ruleId ?? null,
      citation: cite,
    };
    duel.history.push(entry);
    duel.lastRuling = entry;

    return {
      ok: true,
      ruling: { ...ruling, p1Delta, p2Delta, patienceDelta },
      action,
      p1Delta,
      p2Delta,
      p1Score: duel.p1.score,
      p2Score: duel.p2.score,
      patience: duel.p2.patience,
      question: {
        text: locQ.text,
        reply: locQ.reply,
        why: locQ.why,
        answer: locQ.answer,
        ruleId: locQ.ruleId ?? null,
        citation: cite,
        good: Boolean(locQ.good),
      },
    };
  }

  function finalizeDuelWinner(duel) {
    if (duel.p2.patience <= 0) {
      duel.winner = 'p1';
      duel.winReason = 'contempt';
      return;
    }
    if (duel.p1.score > duel.p2.score) {
      duel.winner = 'p1';
      duel.winReason = 'score';
    } else if (duel.p2.score > duel.p1.score) {
      duel.winner = 'p2';
      duel.winReason = 'score';
    } else {
      duel.winner = 'draw';
      duel.winReason = 'tie';
    }
  }

  function advanceDuel(duel) {
    if (!duel || duel.phase !== 'ruling') return { done: duel?.phase === 'end', phase: duel?.phase ?? 'end', actChanged: false, duel };
    const prevAct = duelActIndex(duel);
    if (duel.p2.patience <= 0 || duel.roundIndex + 1 >= duel.plan.length) {
      duel.phase = 'end';
      finalizeDuelWinner(duel);
      return { done: true, phase: 'end', actChanged: false, duel };
    }
    duel.roundIndex += 1;
    const nextAct = duelActIndex(duel);
    duel.selectedQuestionIndex = null;
    duel.shown = 0;
    duel.lastRuling = null;
    duel.candidateIndices = buildDuelCandidateIndices(duel, nextAct);
    duel.phase = 'p1Pick';
    return {
      done: false,
      phase: 'p1Pick',
      actChanged: nextAct !== prevAct,
      duel,
    };
  }

  function getDuelQuestion(duel, lang = 'vi') {
    if (!duel || ['p1Pick', 'handoff'].includes(duel.phase)) return null;
    const q = duelLocalizedQuestion(duel, lang);
    if (!q) return null;
    const revealAll = duel.phase === 'ruling' || duel.phase === 'end';
    return {
      text: q.text,
      units: revealUnits(q.text),
      reply: revealAll ? q.reply : '',
      why: revealAll ? q.why : '',
      answer: revealAll ? q.answer : null,
      ruleId: revealAll ? (q.ruleId ?? null) : null,
      citation: revealAll && q.ruleId && RULES[q.ruleId] ? RULES[q.ruleId].citation : '',
    };
  }

  function getDuelState(duel, lang = 'vi') {
    if (!duel) return null;
    const loc = localizedTrial(safeCase(duel.caseId), lang);
    const a = duelActIndex(duel);
    const act = duel.phase === 'end' ? null : loc.acts[a];
    const hideQuestion = duel.phase === 'p1Pick' || duel.phase === 'handoff' || duel.phase === 'end';
    const q = hideQuestion ? null : duelLocalizedQuestion(duel, lang);
    const last = duel.lastRuling && duel.phase === 'ruling'
      ? {
          ...duel.lastRuling,
          why: duelLocalizedQuestion(duel, lang, duel.lastRuling.questionIndex)?.why ?? '',
          reply: duelLocalizedQuestion(duel, lang, duel.lastRuling.questionIndex)?.reply ?? '',
        }
      : null;
    return {
      mode: 'duel',
      phase: duel.phase,
      caseId: duel.caseId,
      caseTitle: loc.title,
      tier: duel.tier,
      round: duel.roundIndex + 1,
      totalRounds: duel.plan.length,
      actIndex: a,
      totalActs: loc.acts.length,
      actId: act?.id ?? 'end',
      actTitle: act?.title ?? '',
      actRule: act?.rule ?? '',
      examination: act?.exam ?? 'none',
      witness: act?.witness ?? null,
      p1: { ...duel.p1 },
      p2: { ...duel.p2 },
      questionText: q ? q.text : null,
      units: q ? revealUnits(q.text) : [],
      shown: hideQuestion ? 0 : duel.shown,
      decideStart: duel.decideStart,
      decideLen: duel.decideLen,
      armedAt: duel.armedAt,
      lastRuling: last,
      winner: duel.winner,
      winReason: duel.winReason,
    };
  }

  function getDuelResult(duel) {
    if (!duel) return null;
    if (!duel.winner) finalizeDuelWinner(duel);
    return {
      mode: 'duel',
      winner: duel.winner,
      winReason: duel.winReason,
      p1: { ...duel.p1 },
      p2: { ...duel.p2 },
      roundsCompleted: duel.history.length,
      totalRounds: duel.plan.length,
      history: duel.history.slice(),
    };
  }

  // --- 2-4 Player Party Mode ---
  function buildPartySchedule(party, totalTurns) {
    const trial = safeCase(party.caseId);
    const perActPools = trial.acts.map((act, a) => {
      const valid = act.questions
        .map((q, qi) => ({ q, a, qi }))
        .filter(({ q }) => !q.readRecord);
      const proper = shuffleWith(valid.filter(({ q }) => q.answer === 'pass'), () => nextRand(party));
      const traps = shuffleWith(valid.filter(({ q }) => q.answer !== 'pass'), () => nextRand(party));
      // Interleave trap & proper so players face varied questions
      const mixed = [];
      let pi = 0;
      let ti = 0;
      while (pi < proper.length || ti < traps.length) {
        if (ti < traps.length) mixed.push(traps[ti++]);
        if (pi < proper.length) mixed.push(proper[pi++]);
      }
      return mixed;
    });

    const schedule = [];
    let actCursor = 0;
    const actOffsets = trial.acts.map(() => 0);
    while (schedule.length < totalTurns) {
      const pool = perActPools[actCursor];
      if (actOffsets[actCursor] < pool.length) {
        const picked = pool[actOffsets[actCursor]++];
        schedule.push({ actIndex: picked.a, questionIndex: picked.qi });
      }
      actCursor = (actCursor + 1) % trial.acts.length;
      if (actOffsets.every((off, idx) => off >= perActPools[idx].length)) break;
    }
    return schedule;
  }

  function createParty(options = {}) {
    const caseId = safeCase(options.caseId).id;
    const tier = safeTier(options.tier);
    const lang = options.lang === 'en' ? 'en' : 'vi';
    const seed = (Number(options.seed) || 1) >>> 0 || 1;
    const rawNames = Array.isArray(options.names) ? options.names : [];
    const requestedCount = Number(options.playerCount) || rawNames.length || 3;
    const count = Math.max(2, Math.min(4, requestedCount));
    const turnsPerPlayer = Math.max(1, Math.min(6, Number(options.turnsPerPlayer) || 3));

    const players = Array.from({ length: count }, (_, idx) => ({
      id: `p${idx + 1}`,
      index: idx,
      name: cleanPlayerName(rawNames[idx], lang === 'en' ? `Player ${idx + 1}` : `Người chơi ${idx + 1}`),
      score: 0,
      streak: 0,
      bestStreak: 0,
      sustained: 0,
      perfect: 0,
      passed: 0,
      missed: 0,
      overruled: 0,
      turns: 0,
    }));

    const party = {
      mode: 'party',
      _rng: Math.imul(seed, 2654435761) >>> 0 || 1,
      seed,
      caseId,
      tier,
      players,
      turnsPerPlayer,
      schedule: [],
      turnIndex: 0,
      phase: 'ask',
      shown: 0,
      qStart: 0,
      decideStart: 0,
      decideLen: DIFF[tier].window,
      armedAt: 0,
      prevPhase: '',
      seenReason: [],
      elapsed: 0,
      history: [],
      lastRuling: null,
    };
    party.schedule = buildPartySchedule(party, count * turnsPerPlayer);
    return party;
  }

  function partyCurrentSlot(party) {
    return party.schedule[party.turnIndex] ?? null;
  }

  function partyActiveIndex(party) {
    return party.turnIndex % party.players.length;
  }

  function getPartyTurn(party, lang = 'vi') {
    if (!party) return null;
    const loc = localizedTrial(safeCase(party.caseId), lang);
    const slot = partyCurrentSlot(party);
    const activeIndex = partyActiveIndex(party);
    const nextIndex = (party.turnIndex + 1) % party.players.length;
    if (!slot || party.phase === 'end') {
      return {
        mode: 'party',
        phase: 'end',
        caseId: party.caseId,
        caseTitle: loc.title,
        turn: party.turnIndex,
        totalTurns: party.schedule.length,
        activePlayerIndex: activeIndex,
        activePlayer: party.players[activeIndex],
        nextPlayer: null,
        actIndex: 0,
        totalActs: loc.acts.length,
        actTitle: '',
        examination: 'none',
        witness: null,
        question: null,
        units: [],
      };
    }
    const act = loc.acts[slot.actIndex];
    const q = act.questions[slot.questionIndex];
    return {
      mode: 'party',
      phase: party.phase,
      caseId: party.caseId,
      caseTitle: loc.title,
      turn: party.turnIndex + 1,
      totalTurns: party.schedule.length,
      activePlayerIndex: activeIndex,
      activePlayer: { ...party.players[activeIndex] },
      nextPlayer: party.turnIndex + 1 < party.schedule.length ? { ...party.players[nextIndex] } : null,
      actIndex: slot.actIndex,
      totalActs: loc.acts.length,
      actId: act.id,
      actTitle: act.title,
      actRule: act.rule,
      examination: act.exam,
      witness: act.witness,
      question: q,
      units: revealUnits(q.text),
    };
  }

  function startPartyTurn(party, now = 0, lang = 'vi') {
    if (!party || party.turnIndex >= party.schedule.length) return { ok: false };
    const slot = partyCurrentSlot(party);
    const loc = localizedTrial(safeCase(party.caseId), lang);
    const act = loc.acts[slot.actIndex];
    const q = act.questions[slot.questionIndex];
    const tier = DIFF[party.tier];
    startQuestion(party, { tutorial: false }, tier, now);
    party.decideLen = tier.window;
    party.elapsed = now;
    party.lastRuling = null;
    return {
      ok: true,
      phase: party.phase,
      turn: party.turnIndex + 1,
      totalTurns: party.schedule.length,
      activePlayerIndex: partyActiveIndex(party),
      activePlayer: { ...party.players[partyActiveIndex(party)] },
      actIndex: slot.actIndex,
      witness: act.witness,
      examination: act.exam,
      questionText: q.text,
      units: revealUnits(q.text),
    };
  }

  function revealPartyQuestion(party, lang = 'vi', unitCount, now) {
    if (!party || party.phase !== 'ask') return 0;
    party.elapsed = now;
    revealQuestion(party, DIFF[party.tier], lang, unitCount, now);
    return party.shown;
  }

  function openPartyDecision(party, now) {
    if (!party) return false;
    party.elapsed = now;
    party.phase = 'decide';
    party.decideStart = now;
    party.decideLen = DIFF[party.tier].window;
    return false;
  }

  function armPartyObjection(party, now) {
    if (!party || (party.phase !== 'ask' && party.phase !== 'decide')) return false;
    party.elapsed = now;
    armObjection(party, now);
    return true;
  }

  function partyTimedOut(party, now) {
    if (!party) return null;
    party.elapsed = now;
    return timedOut(party, now);
  }

  function resolvePartyCall(party, action, now = party.elapsed ?? 0, lang = 'vi') {
    if (!party || !['ask', 'decide', 'armedWait'].includes(party.phase)) return { ok: false };
    const slot = partyCurrentSlot(party);
    if (!slot) return { ok: false };
    party.elapsed = now;

    const rawQ = safeCase(party.caseId).acts[slot.actIndex].questions[slot.questionIndex];
    const locQ = localizedTrial(safeCase(party.caseId), lang).acts[slot.actIndex].questions[slot.questionIndex];
    const playerIdx = partyActiveIndex(party);
    const player = party.players[playerIdx];

    const { revealed, perfect } = callTiming(party, action);
    const ruling = judge(rawQ, action, revealed, perfect);

    let rawDelta = 0;
    if (ruling.kind === 'sustained') {
      player.sustained += 1;
      if (ruling.perfect) player.perfect += 1;
      player.streak += 1;
      player.bestStreak = Math.max(player.bestStreak, player.streak);
      rawDelta =
        PARTY_SCORE.sustained +
        (ruling.perfect ? PARTY_SCORE.perfect : 0) +
        (player.streak >= 2 ? PARTY_SCORE.streakBonus : 0);
    } else if (ruling.kind === 'passed') {
      player.passed += 1;
      player.streak += 1;
      player.bestStreak = Math.max(player.bestStreak, player.streak);
      rawDelta = PARTY_SCORE.passed + (rawQ.good ? PARTY_SCORE.goodBonus : 0);
    } else if (ruling.kind === 'missed') {
      player.missed += 1;
      player.streak = 0;
      rawDelta = PARTY_SCORE.missed;
    } else {
      player.overruled += 1;
      player.streak = 0;
      rawDelta = PARTY_SCORE.overruled;
    }

    const beforeScore = player.score;
    player.score = Math.max(0, player.score + rawDelta);
    const pointsDelta = player.score - beforeScore;
    player.turns += 1;
    party.phase = 'ruling';

    const cite = rawQ.ruleId && RULES[rawQ.ruleId] ? RULES[rawQ.ruleId].citation : '';
    const entry = {
      turn: party.turnIndex + 1,
      playerIndex: playerIdx,
      playerId: player.id,
      actIndex: slot.actIndex,
      questionIndex: slot.questionIndex,
      action,
      kind: ruling.kind,
      perfect: Boolean(ruling.perfect),
      pointsDelta,
      rawDelta,
      answer: rawQ.answer,
      ruleId: rawQ.ruleId ?? null,
      citation: cite,
    };
    party.history.push(entry);
    party.lastRuling = entry;

    return {
      ok: true,
      ruling: { ...ruling, pointsDelta, rawDelta },
      action,
      playerIndex: playerIdx,
      player: { ...player },
      pointsDelta,
      question: {
        text: locQ.text,
        reply: locQ.reply,
        why: locQ.why,
        answer: locQ.answer,
        ruleId: locQ.ruleId ?? null,
        citation: cite,
        good: Boolean(locQ.good),
      },
    };
  }

  function advanceParty(party) {
    if (!party || party.phase !== 'ruling') {
      return { done: party?.phase === 'end', phase: party?.phase ?? 'end', actChanged: false, activePlayer: null, party };
    }
    const prevAct = partyCurrentSlot(party)?.actIndex;
    if (party.turnIndex + 1 >= party.schedule.length) {
      party.phase = 'end';
      return { done: true, phase: 'end', actChanged: false, activePlayer: null, party };
    }
    party.turnIndex += 1;
    const nextSlot = partyCurrentSlot(party);
    startPartyTurn(party, 0);
    return {
      done: false,
      phase: party.phase,
      actChanged: nextSlot.actIndex !== prevAct,
      activePlayer: { ...party.players[partyActiveIndex(party)] },
      party,
    };
  }

  function getPartyLeaderboard(party) {
    if (!party) return [];
    const sorted = party.players
      .map((p) => ({ ...p }))
      .sort((a, b) =>
        b.score - a.score ||
        b.bestStreak - a.bestStreak ||
        b.sustained - a.sustained ||
        a.overruled - b.overruled ||
        a.index - b.index
      );
    let currentRank = 1;
    return sorted.map((p, idx) => {
      if (idx > 0) {
        const prev = sorted[idx - 1];
        const tied =
          p.score === prev.score &&
          p.bestStreak === prev.bestStreak &&
          p.sustained === prev.sustained &&
          p.overruled === prev.overruled;
        if (!tied) currentRank = idx + 1;
      }
      return { ...p, rank: currentRank };
    });
  }

  function getPartyResult(party) {
    if (!party) return null;
    const leaderboard = getPartyLeaderboard(party);
    const winners = leaderboard.filter((p) => p.rank === 1);
    return {
      mode: 'party',
      leaderboard,
      winners,
      isTie: winners.length > 1,
      turnsCompleted: party.history.length,
      totalTurns: party.schedule.length,
      history: party.history.slice(),
    };
  }

  window.SustainedMultiplayer = {
    MODES,
    DUEL_SCORE,
    PARTY_SCORE,
    reasonsForAct,
    // Duel (1v1)
    createDuel,
    getDuelCandidates,
    pickDuelQuestion,
    confirmDuelHandoff,
    revealDuelQuestion,
    openDuelDecision,
    armDuelObjection,
    duelTimedOut,
    resolveDuelCall,
    advanceDuel,
    getDuelQuestion,
    getDuelState,
    getDuelResult,
    // Party (2-4 players)
    createParty,
    getPartyTurn,
    startPartyTurn,
    revealPartyQuestion,
    openPartyDecision,
    armPartyObjection,
    partyTimedOut,
    resolvePartyCall,
    advanceParty,
    getPartyLeaderboard,
    getPartyResult,
  };
})();
