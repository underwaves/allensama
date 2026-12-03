/**
 * ====================================================================
 * Allensama Café - Configuration & Data Store
 * ร้านรับวาดภาพคอมมิชชั่น Allensama โดย อัลเลนซัง (แบมแบม)
 * เจ้าของร้านสามารถแก้ไขราคา, คิวงาน, แกลเลอรี และข้อมูลติดต่อได้ที่นี่
 * ====================================================================
 */

const ALLENSAMA_CONFIG = {
  // ข้อมูลร้านค้าทั่วไป
  shop: {
    name: "Allensama",
    owner: "อัลเลนซัง",
    nickname: "แบมแบม",
    tagline: "Aesthetic Café & Art Commission Studio",
    statusBadge: "☕ เปิดรับคอมมิชชั่นตามปกติ (Open)",
    isOpen: true,
    welcomeQuote: "ยินดีต้อนรับสู่ Allensama Studio รับวาดภาพคอมมิชชั่นสไตล์อบอุ่นละมุนตา โดย อัลเลนซัง (แบมแบม) ค่ะ แวะชมตัวอย่างผลงานและเลือกเมนูที่ถูกใจได้เลยนะคะ",
    subWelcome: "เปิดรับงานวาดภาพสไตล์พาสเทลคาเฟ่ อบอุ่น เรียบหรู และใส่ใจทุกรายละเอียด แวะชมเมนูและผลงานก่อนได้เลยค่ะ",
    mascotName: "เชฟครีมมี่ (Creamy Chef)",
    mascotDesc: "มาสคอตน้องแมวสีครีม สัญลักษณ์ความอบอุ่นของ Allensama",
    mascotImage: "assets/images/decor/decor-chef-cherry.png",
    mascotShape: "auto",
    mascotQuotes: [
      "ยินดีต้อนรับสู่ Allensama Studio ค่ะ ☕",
      "รับกาแฟอุ่น ๆ สักแก้ว แล้วแวะชมตัวอย่างผลงานก่อนได้นะคะ ✨",
      "สามารถตรวจสอบคิวงานและรายละเอียดด้านล่างได้เลยค่ะ",
      "หากมีข้อสงสัยหรือต้องการปรึกษาบรีฟ ทักแชทมาคุยกันได้เสมอนะคะ ♡",
      "พร้อมสร้างสรรค์ผลงานภาพวาดที่ตรงใจคุณค่ะ 🎨",
      "ขอบคุณที่แวะมาเยี่ยมชมร้าน Allensama นะคะ 🧁"
    ]
  },

  // เพลงประกอบร้านคาเฟ่ (YouTube BGM)
  bgm: {
    enabled: true,
    youtubeUrl: "https://youtu.be/BGiZSH-ozvM",
    title: "Let’s relax with some music - roti ☕✨",
    volume: 50,
    autoplay: true,
    loop: true
  },

  // ช่องทางติดต่ออย่างเป็นทางการ
  contacts: {
    facebook: {
      name: "KumaSama",
      handle: "KumaSama",
      url: "https://www.facebook.com/search/top?q=KumaSama",
      icon: "fab fa-facebook-f",
      badge: "ทักแชทสอบถามคิวได้เลย"
    },
    instagram: {
      name: "isabe_1223",
      handle: "@isabe_1223",
      url: "https://www.instagram.com/isabe_1223",
      icon: "fab fa-instagram",
      badge: "อัปเดตผลงาน & สตอรี่"
    },
    twitter: {
      name: "AllenSama",
      handle: "@AllenSama",
      url: "https://x.com/AllenSama",
      icon: "fab fa-x-twitter",
      badge: "พูดคุย & เช็กคิวงาน"
    }
  },

  // เมนูราคาคอมมิชชั่น (Commission Menu) สไตล์ร้านคาเฟ่
  // * เจ้าของร้านสามารถแก้ไขราคาและเงื่อนไขตรง price และ details ได้เลย *
  commissionMenu: [
    {
      id: "chibi",
      category: "Chibi / SD",
      badge: "🍓 Signature Drink",
      tableNo: "DRINK #01",
      title: "Chibi / SD Style",
      drinkPairing: "Strawberry Milk Chibi Frappe",
      subtitle: "จิบิตัวเล็กปุ๊กปิ๊ก น่ารักสดใส สไตล์สตรอว์เบอร์รี่นมสด",
      image: "assets/images/sample-chibi.svg",
      price: "เริ่มต้น ฿ 350.-",
      priceNote: "(ใช้งานส่วนบุคคล)",
      estimatedDays: "3 - 5 วัน",
      features: [
        "ความละเอียด 300 DPI คมชัด",
        "ไฟล์ที่ได้รับ: .PNG (พื้นหลังใส) และ .JPG โทนอุ่น",
        "แถมฟรีของตกแต่งสไตล์คาเฟ่ 1-2 ชิ้น (แก้วกาแฟ, ขนม)",
        "แก้ไขภาพร่าง (Sketch) ได้ 2 ครั้งฟรี",
        "เชิงพาณิชย์: กรุณาสอบถามราคาเพิ่มเติม"
      ],
      details: "เหมาะสำหรับทำโปรไฟล์, พวงกุญแจ, สติกเกอร์ หรือของขวัญน่ารัก ๆ",
      recommendedFor: "Profile / Keychain / Gift"
    },
    {
      id: "bustup",
      category: "Bust-Up",
      badge: "☕ Barista's Pick",
      tableNo: "DRINK #02",
      title: "Bust-up / Headshot",
      drinkPairing: "Caramel Macchiato Portrait",
      subtitle: "ภาพครึ่งตัวบน โคลสอัพใบหน้าและดวงตาเป็นประกาย",
      image: "assets/images/sample-bustup.svg",
      price: "เริ่มต้น ฿ 550.-",
      priceNote: "(ใช้งานส่วนบุคคล)",
      estimatedDays: "4 - 7 วัน",
      features: [
        "ภาพช่วงศีรษะถึงเนินอก/ไหล่ สัดส่วนสวยงาม",
        "ความละเอียดสูง 300 DPI ขนาด 2000x2000 px ขึ้นไป",
        "ไฟล์ที่ได้รับ: .PNG (พื้นหลังใส) และ .JPG พื้นหลังคาเฟ่",
        "แก้ไขภาพร่างได้ 2 ครั้ง / ปรับแต่งสีได้ 1 ครั้ง",
        "เชิงพาณิชย์: กรุณาสอบถามราคาเพิ่มเติม"
      ],
      details: "เน้นดวงตาเป็นประกาย เส้นผมพลิ้วไหว เหมาะกับโปรไฟล์ VTuber หรือภาพแทนตัว",
      recommendedFor: "Avatar / Profile / VTuber Icon"
    },
    {
      id: "halfbody",
      category: "Half Body",
      badge: "🍵 Matcha Specialty",
      tableNo: "DRINK #03",
      title: "Half Body",
      drinkPairing: "Matcha Cream Latte",
      subtitle: "ภาพครึ่งตัว เน้นท่าทาง ชุด และไอเทมเครื่องดื่มคาเฟ่",
      image: "assets/images/sample-halfbody.svg",
      price: "เริ่มต้น ฿ 850.-",
      priceNote: "(ใช้งานส่วนบุคคล)",
      estimatedDays: "5 - 10 วัน",
      features: [
        "ภาพช่วงศีรษะถึงเอวหรือต้นขา ดีเทลชุดครบ",
        "ท่าทางตามบรีฟ พร้อมพร็อพ/แก้วกาแฟหรือขนมหวาน",
        "ไฟล์ที่ได้รับ: .PNG (พื้นหลังใส) และ .JPG พื้นหลัง",
        "ความละเอียด 300 DPI (A5 หรือขนาดตามตกลง)",
        "แก้ไขภาพร่างได้ 3 ครั้ง / ปรับแต่งสีได้ 1 ครั้ง"
      ],
      details: "เห็นรายละเอียดชุด เครื่องแต่งกาย และท่าทางชัดเจน เหมาะกับโปสเตอร์ขนาดเล็ก",
      recommendedFor: "Cover / Standee / Social Banner"
    },
    {
      id: "fullbody",
      category: "Full Body",
      badge: "✨ Special Drip",
      tableNo: "DRINK #04",
      title: "Full Body",
      drinkPairing: "Lavender Earl Grey Special",
      subtitle: "ภาพเต็มตัว จัดเต็มหัวจรดเท้า ท่วงท่ามีชีวิตชีวา",
      image: "assets/images/sample-fullbody.svg",
      price: "เริ่มต้น ฿ 1,290.-",
      priceNote: "(ใช้งานส่วนบุคคล)",
      estimatedDays: "7 - 14 วัน",
      features: [
        "วาดเต็มตัวตั้งแต่หัวจรดเท้า รายละเอียดชุดครบ",
        "โพสท่าทางได้ตามต้องการ มีพลังและมีชีวิตชีวา",
        "ไฟล์ที่ได้รับ: .PNG (พื้นหลังใส) และ .JPG High-Res",
        "ความละเอียด 300 DPI (A4 หรือขนาดตามตกลง)",
        "แก้ไขภาพร่างได้ 3 ครั้ง / ปรับแต่งสีได้ 2 ครั้ง"
      ],
      details: "เหมาะสำหรับทำ Standee อะคริลิก, การ์ดสะสม, ตัวละครหลัก หรือภาพฉลองโอกาสพิเศษ",
      recommendedFor: "Acrylic Standee / Poster / Full Character"
    },
    {
      id: "custom",
      category: "Character Design",
      badge: "🍰 Afternoon Tea Set",
      tableNo: "SPECIAL #05",
      title: "Character & Mascot Design",
      drinkPairing: "Chef's Special Afternoon Tea Course",
      subtitle: "ออกแบบตัวละคร / มาสคอตประจำตัวจากศูนย์",
      image: "assets/images/sample-custom.svg",
      price: "เริ่มต้น ฿ 1,890.-",
      priceNote: "(ใช้งานส่วนบุคคล / แถมฟรี Chibi)",
      estimatedDays: "10 - 20 วัน",
      features: [
        "ออกแบบตัวละครใหม่ตาม Mood & Tone ที่ต้องการ",
        "เอกสาร Character Sheet (ด้านหน้า, รายละเอียด, คู่สี)",
        "แถมฟรีภาพ Mini Chibi สำหรับโปรไฟล์ 1 รูป",
        "ให้คำปรึกษาคู่สีและดีไซน์ตลอดขั้นตอนการทำงาน",
        "โอนสิทธิ์การนำไปใช้วาดต่อและพัฒนาตัวละคร"
      ],
      details: "เหมาะสำหรับผู้ที่ต้องการมีตัวละครประจำตัว มาสคอตช่อง หรือ VTuber Debut",
      recommendedFor: "Original Character / Channel Mascot / VTuber"
    }
  ],

  // เงื่อนไขและข้อตกลงในการสั่งงาน (Terms of Service & Workflow)
  workflowSteps: [
    {
      step: 1,
      title: "1. สั่งเมนู & ส่งบรีฟ",
      desc: "ทักแชทบอกประเภทงานที่ต้องการ รายละเอียดตัวละคร ท่าทาง หรือรูปภาพอ้างอิง",
      icon: "fa-solid fa-mug-hot"
    },
    {
      step: 2,
      title: "2. ยืนยันคิว & จ่ายมัดจำ",
      desc: "ตกลงระยะเวลาและราคา ชำระมัดจำเพื่อลงคิวงานอย่างเป็นทางการ",
      icon: "fa-solid fa-calendar-check"
    },
    {
      step: 3,
      title: "3. ร่างภาพ (Sketch)",
      desc: "ส่งภาพร่างโครงสร้างและท่าทาง ตรวจสอบและแก้ไขได้ฟรีตามสิทธิ์ของแต่ละเมนู",
      icon: "fa-solid fa-paintbrush"
    },
    {
      step: 4,
      title: "4. ตัดเส้น & ลงสีจริง",
      desc: "ลงสีและใส่แสงเงาตามธีมพาสเทลคาเฟ่ ส่งตัวอย่างภาพเช็กโทนสี",
      icon: "fa-solid fa-wand-magic-sparkles"
    },
    {
      step: 5,
      title: "5. เสิร์ฟผลงานผ่าน Drive",
      desc: "ส่งมอบไฟล์ต้นฉบับความละเอียดสูง (.PNG / .JPG) ทาง Google Drive พร้อมใช้งาน",
      icon: "fa-solid fa-heart"
    }
  ],

  terms: [
    "รับวาด: มนุษย์ (หญิง/ชาย), ตัวละครแฟนอาร์ต (Fanart), ออริจินอล (OC), จิบิ, สัตว์น่ารัก",
    "ไม่รับวาด (Do Not Draw): NSFW/18+, หุ่นยนต์/ยานเกราะซับซ้อน (Mecha), ความรุนแรงขั้นรุนแรง (Gore)",
    "การแก้ไขงาน: สามารถแก้ได้ตามโควต้าในขั้นตอนร่างภาพ (Sketch) หากลงสีเสร็จแล้วขอสงวนสิทธิ์แก้ได้เฉพาะโทนสีเล็กน้อย",
    "ระยะเวลาทำงาน: 3-14 วันโดยประมาณตามคิวและประเภทงาน หากต้องการงานด่วน (Rush Job) สอบถามคิวล่วงหน้า",
    "การนำไปใช้: ราคาที่แสดงเบื้องต้นสำหรับการใช้งานส่วนบุคคล (Personal Use) หากใช้เชิงพาณิชย์ (Commercial Use เช่น ทำสินค้าขาย/สตรีมเมอร์) โปรดแจ้งก่อนเพื่อคำนวณราคาที่เหมาะสม"
  ],

  // แกลเลอรีผลงาน (Gallery)
  // สามารถเพิ่มรูปภาพ ลิงก์ และคำอธิบายได้ที่นี่
  gallery: [
    {
      id: "gal-1",
      title: "Strawberry Café Chibi",
      category: "chibi",
      categoryName: "Chibi / SD",
      image: "assets/images/sample-chibi.svg",
      description: "น้องสาวเสิร์ฟสตรอว์เบอร์รี่ลาเต้ประจำคาเฟ่ ลายเส้นปุ๊กปิ๊กสีพาสเทลละมุนใจ",
      tags: ["Chibi", "Pastel", "Cafe"]
    },
    {
      id: "gal-2",
      title: "Warm Caramel Beret Girl",
      category: "bustup",
      categoryName: "Bust-Up",
      image: "assets/images/sample-bustup.svg",
      description: "ภาพครึ่งตัวบน โทนคาราเมลอบอุ่นพร้อมหมวกเบเร่ต์สีม่วงพาสเทล",
      tags: ["Bust-up", "Warm Tone", "Portrait"]
    },
    {
      id: "gal-3",
      title: "Matcha Mint Artist Barista",
      category: "halfbody",
      categoryName: "Half Body",
      image: "assets/images/sample-halfbody.svg",
      description: "บาริสต้าสาวนักวาดภาพ โทนชาเขียวมัทฉะมิ้นต์สดชื่น สดใสและมีสไตล์",
      tags: ["Half Body", "Green Matcha", "Palette"]
    },
    {
      id: "gal-4",
      title: "Starlight Idol Full Body",
      category: "fullbody",
      categoryName: "Full Body",
      image: "assets/images/sample-fullbody.svg",
      description: "ภาพวาดเต็มตัวชุดไอดอลคาเฟ่สีม่วงพาสเทล พร้อมประกายดาววิบวับ",
      tags: ["Full Body", "Starlight", "Idol"]
    },
    {
      id: "gal-5",
      title: "Creamy-chan Mascot Concept",
      category: "mascot",
      categoryName: "Mascot & Character",
      image: "assets/images/decor/decor-chef-cherry.png",
      description: "มาสคอตน้องแมวขนฟูสีครีมในแก้วเครื่องดื่ม สัญลักษณ์ความอบอุ่นของ Allensama",
      tags: ["Mascot", "Cat in Cup", "Creamy"]
    },
    {
      id: "gal-6",
      title: "Fairy Cat Character Reference",
      category: "custom",
      categoryName: "Character Design",
      image: "assets/images/sample-custom.svg",
      description: "ชีทออกแบบตัวละครภูตแมวน้อยประจำร้าน พร้อมพาเลทต์สีและสีหน้าหลากหลาย",
      tags: ["Design Sheet", "Color Palette", "OC"]
    },
    {
      id: "gal-7",
      title: "Peach Blossom Summer Maid",
      category: "chibi",
      categoryName: "Chibi / SD",
      image: "assets/images/sample-chibi.svg",
      description: "น้องเมดสาวเสิร์ฟธีมพีชบลอสซั่ม โบว์ชมพูหวานละมุนพร้อมรอยยิ้มสดใส",
      tags: ["Chibi", "Peach", "Summer"]
    },
    {
      id: "gal-8",
      title: "Honey Waffle Café Duo",
      category: "halfbody",
      categoryName: "Half Body",
      image: "assets/images/sample-halfbody.svg",
      description: "ภาพคู่หูนักชิมวาฟเฟิลราดน้ำผึ้ง บรรยากาศคาเฟ่อบอุ่นยามบ่าย",
      tags: ["Half Body", "Waffle", "Honey"]
    },
    {
      id: "gal-9",
      title: "Sweet Macaron Princess",
      category: "fullbody",
      categoryName: "Full Body",
      image: "assets/images/sample-fullbody.svg",
      description: "เจ้าหญิงมาการองหวานแหวว โทนชมพูพาสเทลประดับไข่มุกวิ้งวับ",
      tags: ["Full Body", "Macaron", "Princess"]
    }
  ],

  // ข้อมูลคิวงาน (Queue Status)
  // สถานะที่ใช้ได้: 'completed' (เสร็จสิ้น), 'in-progress' (กำลังดำเนินงาน), 'waiting' (รอคิว)
  queue: [
    {
      id: "Q01",
      clientName: "คุณView",
      type: "เต็มตัว",
      status: "in-progress",
      statusText: "กำลังดำเนินงาน",
      progress: 10,
      currentStep: "รอคิวเริ่มลงมือ",
      dateBooked: "17 พ.ย. 2569",
      estimatedDone: "ยังไม่แน่นอน"
    },
    {
      id: "Q02",
      clientName: "คุณเมล",
      type: "หัวอก",
      status: "completed",
      statusText: "เสร็จสิ้น (พร้อมส่งมอบ)",
      progress: 100,
      currentStep: "ส่งไฟล์เรียบร้อยแล้วทาง Google Drive ♡",
      dateBooked: "16 พ.ย. 2569",
      estimatedDone: "ภายใน 7 วัน",
      completionDate: "19 พ.ย. 2569"
    },
    {
      id: "Q03",
      clientName: "คุณKum",
      type: "จิบิ",
      status: "waiting",
      statusText: "รอคิว",
      progress: 10,
      currentStep: "รอคิวเริ่มลงมือ",
      dateBooked: "17 พ.ย. 2569",
      estimatedDone: "ยังม่ระบุ"
    },
    {
      id: "Q04",
      clientName: "คุณIFia Chop Maa",
      type: "เต็มตัว",
      status: "waiting",
      statusText: "รอคิว",
      progress: 10,
      currentStep: "รอคิวเริ่มลงมือ",
      dateBooked: "16 พ.ย. 2569",
      estimatedDone: "ไม่ระบุ"
    },
    {
      id: "Q05",
      clientName: "คุณโคสึ",
      type: "จิบิ",
      status: "waiting",
      statusText: "รอคิว",
      progress: 10,
      currentStep: "รอคิวเริ่มลงมือ",
      dateBooked: "16 พ.ย. 2569",
      estimatedDone: "ไม่ระบุ"
    }
  ],

  // ข้อมูลบัตรสะสมแสตมป์ Allensama Café Loyalty Cards
  loyaltySettings: {
    cardTitle: "Allensama Café Loyalty Card",
    subtitle: "บัตรสะสมแสตมป์ความสุข 🐾 สั่งงานสะสมครบ 10 ดวง รับฟรีภาพวาด Mini Chibi พิเศษ!",
    rewardName: "Free Mini Chibi Art 🎁",
    maxStamps: 10
  },

  loyaltyCards: [
    {
      id: "card-q01",
      customerName: "คุณView",
      contact: "คิวงาน: เต็มตัว",
      stamps: 1,
      rewardClaimed: false,
      note: "เปิดบัตรสะสมอัตโนมัติจากคิวงาน #Q01",
      updatedAt: "17 พ.ย. 2569"
    },
    {
      id: "card-q02",
      customerName: "คุณเมล",
      contact: "คิวงาน: หัวอก",
      stamps: 2,
      rewardClaimed: false,
      note: "เปิดบัตรสะสมอัตโนมัติจากคิวงาน #Q02 (ส่งมอบงานแล้ว)",
      updatedAt: "19 พ.ย. 2569"
    },
    {
      id: "card-q03",
      customerName: "คุณKum",
      contact: "คิวงาน: จิบิ",
      stamps: 1,
      rewardClaimed: false,
      note: "เปิดบัตรสะสมอัตโนมัติจากคิวงาน #Q03",
      updatedAt: "17 พ.ย. 2569"
    },
    {
      id: "card-q04",
      customerName: "คุณIFia Chop Maa",
      contact: "คิวงาน: เต็มตัว",
      stamps: 1,
      rewardClaimed: false,
      note: "เปิดบัตรสะสมอัตโนมัติจากคิวงาน #Q04",
      updatedAt: "16 พ.ย. 2569"
    },
    {
      id: "card-q05",
      customerName: "คุณโคสึ",
      contact: "คิวงาน: จิบิ",
      stamps: 1,
      rewardClaimed: false,
      note: "เปิดบัตรสะสมอัตโนมัติจากคิวงาน #Q05",
      updatedAt: "16 พ.ย. 2569"
    },
    {
      id: "card-1",
      customerName: "คุณ K*** (Facebook)",
      contact: "Facebook: KumaSama",
      stamps: 4,
      rewardClaimed: false,
      note: "ลูกค้าประจำ สั่ง Chibi บ่อยค่ะ ♡",
      updatedAt: "14 พ.ย. 2026"
    },
    {
      id: "card-2",
      customerName: "คุณ M*** (Instagram)",
      contact: "Instagram: @m_art",
      stamps: 7,
      rewardClaimed: false,
      note: "สั่ง Half Body 2 รอบ",
      updatedAt: "13 พ.ย. 2026"
    },
    {
      id: "card-3",
      customerName: "คุณ B*** (X / Twitter)",
      contact: "X: @bb_vtuber",
      stamps: 10,
      rewardClaimed: true,
      note: "สะสมครบ 10 ดวงแล้ว (รับภาพฟรีแล้ว 🎉)",
      updatedAt: "10 พ.ย. 2026"
    },
    {
      id: "card-4",
      customerName: "คุณ N*** (Facebook)",
      contact: "Facebook: Natty Art",
      stamps: 2,
      rewardClaimed: false,
      note: "สั่ง Full Body Standee",
      updatedAt: "12 พ.ย. 2026"
    }
  ]
};

// Data Manager helper for LocalStorage Sync & Admin Backoffice
const DataManager = {
  STORAGE_KEY: "ALLENSAMA_DATA_STORE",
  _cachedData: null,

  get() {
    if (this._cachedData) {
      return this._cachedData;
    }
    if (window.ALLENSAMA_CONFIG && window.ALLENSAMA_CONFIG !== ALLENSAMA_CONFIG) {
      this._cachedData = window.ALLENSAMA_CONFIG;
      return this._cachedData;
    }
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        const merged = { ...ALLENSAMA_CONFIG, ...parsed };

        // Clean out any lingering baby talk from previous saves
        const cleanText = (str) => {
          if (typeof str !== "string") return str;
          return str.replace(/งับ/g, "ค่ะ")
                    .replace(/คั๊บ/g, "ค่ะ")
                    .replace(/วะฮ่าฮ่า/g, "")
                    .replace(/ดูน้า/g, "ดูนะคะ")
                    .replace(/ก่อนได้เลยน้า/g, "ก่อนได้เลยนะคะ")
                    .trim();
        };

        if (merged.shop) {
          if (merged.shop.statusBadge) merged.shop.statusBadge = cleanText(merged.shop.statusBadge);
          if (merged.shop.welcomeQuote) merged.shop.welcomeQuote = cleanText(merged.shop.welcomeQuote);
          if (Array.isArray(merged.shop.mascotQuotes)) {
            merged.shop.mascotQuotes = merged.shop.mascotQuotes.map(cleanText);
            if (merged.shop.mascotQuotes.some(q => q.includes("อัลเลน หรือแบมแบม ฝากตัวด้วยนะคะ"))) {
              merged.shop.mascotQuotes = ALLENSAMA_CONFIG.shop.mascotQuotes;
            }
          }
        }

        if (!merged.shop) merged.shop = { ...ALLENSAMA_CONFIG.shop };
        if (!merged.shop.mascotQuotes || merged.shop.mascotQuotes.some(q => q.includes("วะฮ่าฮ่า"))) {
          merged.shop.mascotQuotes = ALLENSAMA_CONFIG.shop.mascotQuotes;
        }
        if (!merged.shop.welcomeQuote || merged.shop.welcomeQuote.includes("วะฮ่าฮ่า")) {
          merged.shop.welcomeQuote = ALLENSAMA_CONFIG.shop.welcomeQuote;
        }
        if (!merged.shop.statusBadge || merged.shop.statusBadge.includes("ปกติงับ")) {
          merged.shop.statusBadge = ALLENSAMA_CONFIG.shop.statusBadge;
        }
        if (!merged.shop.mascotImage) {
          merged.shop.mascotImage = ALLENSAMA_CONFIG.shop.mascotImage;
        }
        if (!merged.bgm) {
          merged.bgm = JSON.parse(JSON.stringify(ALLENSAMA_CONFIG.bgm));
        } else {
          merged.bgm.enabled = true;
          merged.bgm.autoplay = true;
          if (!merged.bgm.youtubeUrl || merged.bgm.youtubeUrl.includes("0tOXxuKkE4M") || merged.bgm.youtubeUrl.includes("jfKfPfyJRdk")) {
            merged.bgm.youtubeUrl = ALLENSAMA_CONFIG.bgm.youtubeUrl;
            merged.bgm.title = ALLENSAMA_CONFIG.bgm.title;
          }
          if (typeof merged.bgm.volume !== "number" || merged.bgm.volume < 40) {
            merged.bgm.volume = 65;
          }
        }
        if (!merged.loyaltyCards) merged.loyaltyCards = JSON.parse(JSON.stringify(ALLENSAMA_CONFIG.loyaltyCards));
        if (!merged.loyaltySettings) merged.loyaltySettings = JSON.parse(JSON.stringify(ALLENSAMA_CONFIG.loyaltySettings));
        if (!merged.gallery || merged.gallery.length === 0) {
          merged.gallery = JSON.parse(JSON.stringify(ALLENSAMA_CONFIG.gallery));
        }
        if (!merged.commissionMenu || merged.commissionMenu.length === 0) {
          merged.commissionMenu = JSON.parse(JSON.stringify(ALLENSAMA_CONFIG.commissionMenu));
        }
        this._cachedData = merged;
        window.ALLENSAMA_CONFIG = merged;
        return merged;
      }
    } catch (e) {
      console.warn("Could not read localStorage, fallback to default", e);
    }
    return ALLENSAMA_CONFIG;
  },

  save(data) {
    this._cachedData = data;
    window.ALLENSAMA_CONFIG = data;
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.warn("Could not save to localStorage (quota or private mode), keeping in-memory & cloud", e);
    }
    // Always persist to cloud KV regardless of localStorage status!
    this.saveToCloud(data);
    try {
      window.dispatchEvent(new CustomEvent("allensama-data-updated", { detail: data }));
    } catch (evtErr) {}
    return true;
  },

  async saveToCloud(data) {
    try {
      let token = null;
      try {
        token = sessionStorage.getItem("ALLENSAMA_ADMIN_TOKEN") || (window.memoryStorage && window.memoryStorage["ALLENSAMA_ADMIN_TOKEN"]);
      } catch (storageErr) {}

      const headers = { "Content-Type": "application/json" };
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
      const res = await fetch("/api/data", {
        method: "POST",
        headers: headers,
        body: JSON.stringify(data)
      });
      return res.ok;
    } catch (e) {
      console.warn("Could not save to Cloud KV", e);
      return false;
    }
  },

  async syncFromCloud(onUpdated) {
    try {
      const res = await fetch("/api/data?t=" + Date.now(), { cache: "no-store" });
      if (!res.ok) return null;
      const data = await res.json();
      if (data && data.shop && !data.error && data.exists !== false) {
        const newJson = JSON.stringify(data);
        const hasChanged = this._lastSyncedJson !== newJson;
        this._lastSyncedJson = newJson;
        this._cachedData = data;
        window.ALLENSAMA_CONFIG = data;

        // Safely write to localStorage without crashing if storage quota exceeded
        try {
          localStorage.setItem(this.STORAGE_KEY, newJson);
        } catch (storageErr) {
          console.warn("localStorage quota exceeded on this device, using in-memory cloud data", storageErr);
        }

        // Always notify on the first sync cycle, or whenever cloud data changes
        if (!this._initialSyncDone || hasChanged) {
          this._initialSyncDone = true;
          if (typeof onUpdated === "function") {
            try { onUpdated(data); } catch (e) { console.warn("onUpdated callback error:", e); }
          }
          try {
            window.dispatchEvent(new CustomEvent("allensama-data-updated", { detail: data }));
          } catch (evtErr) {}
        }
        return data;
      }
    } catch (e) {
      console.warn("Could not sync from Cloud KV", e);
    }
    return null;
  },

  reset() {
    try {
      localStorage.removeItem(this.STORAGE_KEY);
      this._cachedData = null;
      window.ALLENSAMA_CONFIG = JSON.parse(JSON.stringify(ALLENSAMA_CONFIG));
      return true;
    } catch (e) {
      return false;
    }
  },

  getPin() {
    // Deprecated: PIN authentication is now securely managed server-side
    return "";
  },

  setPin(newPin) {
    // Deprecated: PIN updates are now handled via /api/auth/change-pin
    return false;
  }
};

// Escape untrusted values before inserting them into HTML templates.
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>\"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
  })[char]);
}

/**
 * Detects whether an image has an opaque background by sampling its 4 corner pixels.
 * If 3 or more corners are opaque (alpha > 35), the image has a solid/photo background.
 * If corners are transparent (alpha <= 35), it is a transparent cutout sticker.
 */
function checkImageHasBackground(src, callback) {
  if (!src) {
    if (typeof callback === "function") callback(false);
    return;
  }

  const cleanSrc = src.split("?")[0].toLowerCase();
  // JPEGs can never have transparent channels
  if (cleanSrc.endsWith(".jpg") || cleanSrc.endsWith(".jpeg") || src.startsWith("data:image/jpeg")) {
    if (typeof callback === "function") callback(true);
    return;
  }

  const img = new Image();
  img.crossOrigin = "Anonymous";
  img.onload = function () {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 24;
      canvas.height = 24;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, 24, 24);
      const data = ctx.getImageData(0, 0, 24, 24).data;

      // 4 corners: (0,0), (23,0), (0,23), (23,23)
      const cornerIndices = [
        0,
        (23) * 4,
        (23 * 24) * 4,
        (23 * 24 + 23) * 4
      ];

      let opaqueCount = 0;
      for (let i = 0; i < cornerIndices.length; i++) {
        const alpha = data[cornerIndices[i] + 3];
        if (alpha > 35) opaqueCount++;
      }

      // If at least 3 corners have solid pixels, image has a background
      const hasBg = opaqueCount >= 3;
      if (typeof callback === "function") callback(hasBg);
    } catch (e) {
      // CORS fallback: if webp/jpg assume background, else assume sticker
      const isLikelyBg = cleanSrc.endsWith(".jpg") || cleanSrc.endsWith(".jpeg") || cleanSrc.endsWith(".webp");
      if (typeof callback === "function") callback(isLikelyBg);
    }
  };
  img.onerror = function () {
    if (typeof callback === "function") callback(false);
  };
  img.src = src;
}

// Initialize window config with saved data if available
if (typeof window !== "undefined") {
  window.DEFAULT_ALLENSAMA_CONFIG = ALLENSAMA_CONFIG;
  window.DataManager = DataManager;
  window.escapeHTML = escapeHTML;
  window.checkImageHasBackground = checkImageHasBackground;
  window.ALLENSAMA_CONFIG = DataManager.get();
}
