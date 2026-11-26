import type { ActivityAction } from '@/lib/activity';
import type { Unit } from '@/lib/missingItems';
import type { PlanId } from '@/lib/plan';
import type { ThemeId } from '@/theme/themes';

export type { Language } from '@/i18n/languages';

export interface Translations {
  appName: string;
  tagline: string;
  settings: string;
  languageSection: string;
  languageToggleLabel: string;
  languageSearch: string;
  languageNoMatch: string;
  planSection: string;
  planIndividual: string;
  planCorporate: string;
  planUpgrade: string;
  planPurchaseFailed: string;
  planPurchaseUnavailable: string;
  planRestore: string;
  planCurrent: string;
  planRestoreDone: string;
  planNames: Record<PlanId, string>;
  planDetails: Record<PlanId, string>;
  themeSection: string;
  themes: Record<ThemeId, string>;
  modeSection: string;
  modeSwitchLabel: string;
  bossMode: string;
  employeeMode: string;
  ownerAccessTitle: string;
  employeeAccessTitle: string;
  signedInAs: string;
  signOut: string;
  signInTitle: string;
  signInSubtitle: string;
  signUpTitle: string;
  signUpSubtitle: string;
  email: string;
  password: string;
  passwordHint: string;
  signInButton: string;
  signUpButton: string;
  signingIn: string;
  signingUp: string;
  switchToSignUp: string;
  switchToSignIn: string;
  authFieldsRequired: string;
  authEmailInvalid: string;
  passwordTooShort: string;
  invalidCredentials: string;
  emailExists: string;
  authGenericError: string;
  authCodeSent: string;
  authCode: string;
  authCodeIncomplete: string;
  authCodeInvalid: string;
  authCodeExpired: string;
  authConfirmCode: string;
  authResendCode: string;
  authSendingCode: string;
  authEmailSendFailed: string;
  authShowPassword: string;
  authHidePassword: string;
  forgotPassword: string;
  forgotPasswordSent: string;
  resetLinkFailed: string;
  resetPasswordOpen: string;
  forgotPasswordMissing: string;
  resetPasswordTitle: string;
  resetPasswordSubtitle: string;
  resetPasswordButton: string;
  resetPasswordSuccess: string;
  resetPasswordInvalid: string;
  passwordReused: string;
  inviteTitle: string;
  inviteSubtitle: string;
  inviteLoadError: string;
  copyLink: string;
  copied: string;
  regenerateLink: string;
  regenerateHint: string;
  regenerating: string;
  connectTitle: string;
  connectSubtitle: string;
  connectPlaceholder: string;
  connectButton: string;
  connectedNote: string;
  disconnect: string;
  invalidLink: string;
  inviteInvalid: string;
  inviteRateLimited: string;
  joinPending: string;
  joinRejected: string;
  joinApprove: string;
  joinReject: string;
  joinRequestsTitle: string;
  joinNameRequired: string;
  liveNote: string;
  workspaceLoading: string;
  noAccessTitle: string;
  noAccessText: string;
  openSettings: string;
  deleteAccount: string;
  deleteAccountConfirm: string;
  passwordInvalid: string;
  pageList: string;
  pageOrders: string;
  pageReturns: string;
  dotsLabel: string;
  ordersTitle: string;
  ordersSubtitle: string;
  orderTitle: (date: string) => string;
  inspectOrder: string;
  repeatOrder: string;
  ordersEmptyTitle: string;
  ordersEmptyText: string;
  orderCopied: (count: number) => string;
  ordersLoadError: string;
  orderCopyError: string;
  photoAdd: string;
  photoChange: string;
  photoRemove: string;
  photoPreview: string;
  photoError: string;
  photoTooLarge: string;
  voiceStart: string;
  voiceStop: string;
  voiceUnsupported: string;
  voiceListening: string;
  voiceNotHeard: string;
  adBanner: string;
  voiceNotUnderstood: string;
  offlineTitle: string;
  offlineBody: string;
  addTitle: string;
  addSubtitle: string;
  productName: string;
  productNamePlaceholder: string;
  quantity: string;
  unit: string;
  units: Record<Unit, string>;
  addButton: string;
  adding: string;
  listTitle: string;
  listSubtitle: string;
  itemCount: (count: number) => string;
  emptyTitle: string;
  emptyText: string;
  loading: string;
  increase: string;
  decrease: string;
  deleteItem: string;
  nameRequired: string;
  quantityInvalid: string;
  loadError: string;
  saveError: string;
  deleteError: string;
  retry: string;
  dismiss: string;
  pageFeedback: string;
  placeOrder: string;
  placeOrderConfirmTitle: string;
  placeOrderConfirmText: string;
  placeOrderConfirmYes: string;
  placeOrderSuccess: (count: number) => string;
  placeOrderEmpty: string;
  placeOrderError: string;
  cancel: string;
  statusLabel: string;
  statusOrdered: string;
  statusReceived: string;
  deleteOrder: string;
  deleteOrderConfirm: string;
  deleteOrderError: string;
  statusError: string;
  inspectHide: string;
  copyConflictTitle: string;
  copyConflictText: (count: number) => string;
  copyModeAdd: string;
  copyModeAddHint: string;
  copyModeReplace: string;
  copyModeReplaceHint: string;
  returnButton: string;
  returnTitle: string;
  returnSubtitle: string;
  returnPageTitle: string;
  returnPageSubtitle: string;
  returnListTitle: string;
  returnListSubtitle: string;
  returnEmptyTitle: string;
  returnEmptyText: string;
  quickAccess: string;
  quickAccessTitle: string;
  suppliersCardTitle: string;
  suppliersCardText: string;
  suppliersTitle: string;
  supplierNew: string;
  supplierNewTitle: string;
  supplierEditTitle: string;
  supplierEmptyTitle: string;
  supplierEmptyText: string;
  supplierName: string;
  supplierPhone: string;
  supplierEmail: string;
  supplierNotes: string;
  supplierNameRequired: string;
  supplierPhoneInvalid: string;
  supplierEmailInvalid: string;
  supplierSave: string;
  supplierSaving: string;
  supplierCancel: string;
  supplierDeleteConfirm: string;
  supplierDeleteYes: string;
  supplierDeleteError: string;
  supplierEditAction: string;
  supplierDeleteAction: string;
  backAction: string;
  returnSubmit: (count: number) => string;
  returnSuccess: (count: number) => string;
  returnError: string;
  returnNothing: string;
  returnedBadge: string;
  feedbackTitle: string;
  feedbackSubtitle: string;
  feedbackPlaceholder: string;
  feedbackSubmit: string;
  feedbackSending: string;
  feedbackSuccess: string;
  feedbackError: string;
  feedbackEmpty: string;
  feedbackEmailSubject: string;
  actorOwner: string;
  actorEmployee: string;
  employeeNameLabel: string;
  employeeNameHint: string;
  activityButton: string;
  activityTitle: string;
  activityEmpty: string;
  activityNew: string;
  activityLoadError: string;
  activityMessages: Record<ActivityAction, (entry: ActivityText) => string>;
  shareButton: string;
  shareTitle: string;
  shareNative: string;
  shareNativeHint: string;
  shareWhatsapp: string;
  shareWhatsappHint: string;
  shareSupplier: string;
  shareSupplierHint: string;
  shareSupplierPick: string;
  shareSupplierNoContact: string;
  shareSupplierEmpty: string;
  shareReturnTitle: string;
  shareReturnHeader: (date: string) => string;
  shareBrand: string;
  shareBrandHint: string;
  shareBrandPick: string;
  shareBrandNoContact: string;
  shareBrandEmpty: string;
  shareCopied: string;
  shareFailed: string;
  back: string;
  shareHeader: (date: string) => string;
  productsCardTitle: string;
  productsCardText: string;
  productsTitle: string;
  productsSubtitle: string;
  productNew: string;
  productNewTitle: string;
  productEditTitle: string;
  productEmptyTitle: string;
  productEmptyText: string;
  productBarcode: string;
  productBarcodeHint: string;
  productBarcodeTaken: string;
  productSave: string;
  productSaving: string;
  productEditAction: string;
  productDeleteAction: string;
  productDeleteConfirm: string;
  productDeleteError: string;
  productReadOnlyHint: string;
  productPickerButton: string;
  productPickerTitle: string;
  productPickerSearch: string;
  productPickerNoMatch: string;
  productPickerEmpty: string;
  productPickerChoose: string;
  productPickerAdd: string;
  productPickerAdding: string;
  employeesCardTitle: string;
  employeesCardText: string;
  employeesTitle: string;
  employeesListTitle: string;
  employeesEmptyTitle: string;
  employeesEmptyText: string;
  employeesSearch: string;
  employeesNoMatch: string;
  employeeLastSeen: (time: string) => string;
  employeeRemoveAction: string;
  employeeRemoveConfirm: string;
  accessViewOnly: string;
  accessViewOnlyHint: string;
  itemLastAdded: (actor: string, time: string) => string;
  itemLastChanged: (actor: string, time: string) => string;
  orderMissingWarning: string;
  orderStatusStamp: (actor: string, time: string) => string;
  supplierReadOnlyHint: string;
  stockCardTitle: string;
  stockCardText: string;
  stocksTitle: string;
  stockNew: string;
  stockNewTitle: string;
  stockEditTitle: string;
  stockEmptyTitle: string;
  stockEmptyText: string;
  stockName: string;
  stockQuantity: string;
  stockUnit: string;
  stockNameRequired: string;
  stockQuantityInvalid: string;
  stockSave: string;
  stockSaving: string;
  stockCancel: string;
  stockDeleteConfirm: string;
  stockDeleteYes: string;
  stockDeleteError: string;
  stockEditAction: string;
  stockDeleteAction: string;
  stockReadOnlyHint: string;
  brandCardTitle: string;
  brandCardText: string;
  brandsTitle: string;
  brandNew: string;
  brandNewTitle: string;
  brandEditTitle: string;
  brandEmptyTitle: string;
  brandEmptyText: string;
  brandName: string;
  brandContact: string;
  brandPhone: string;
  brandEmail: string;
  brandNameRequired: string;
  brandEmailInvalid: string;
  brandSave: string;
  brandSaving: string;
  brandCancel: string;
  brandDeleteConfirm: string;
  brandDeleteYes: string;
  brandDeleteError: string;
  brandEditAction: string;
  brandDeleteAction: string;
  brandReadOnlyHint: string;
  purchasesCardTitle: string;
  purchasesCardText: string;
  purchasesTitle: string;
  purchasesUpload: string;
  purchasesScanning: string;
  purchasesEmptyTitle: string;
  purchasesEmptyText: string;
  purchasesName: string;
  purchasesQuantity: string;
  purchasesPrice: string;
  purchasesChange: string;
  purchasesFirst: string;
  purchasesPrevious: string;
  purchasesSave: string;
  purchasesSaving: string;
  purchasesCancel: string;
  purchasesNoLines: string;
  purchasesReadError: string;
  purchasesTooLarge: string;
  purchasesChartTitle: string;
  purchasesChartPick: string;
  purchasesChartEmpty: string;
  purchasesCompareTitle: string;
  purchasesReadOnlyHint: string;
  purchasesDeleteAction: string;
  purchasesDeleteConfirm: string;
  purchasesDeleteYes: string;
  purchasesAddLine: string;
  purchasesPriceRequired: string;
}

export interface ActivityText {
  actor: string;
  subject: string;
  quantity: number;
}

type ContentLanguage = 'tr' | 'en';

export const translations: Record<ContentLanguage, Translations> = {
  tr: {
    appName: 'Nomiss',
    tagline: 'Eksik ürünlerinizi tek listede takip edin',
    settings: 'Ayarlar',
    languageSection: 'Dil',
    languageToggleLabel: 'Dil seçeneği',
    languageSearch: 'Dil ara',
    languageNoMatch: 'Bu aramaya uyan dil yok.',
    planSection: 'Abonelik Planı',
    planIndividual: 'Bireysel',
    planCorporate: 'Kurumsal',
    planUpgrade: "Paketiniz yetersiz, lütfen Ayarlar'a gidip paketinizi yükseltin.",
    planPurchaseFailed: 'Satın alma tamamlanamadı. Lütfen tekrar deneyin.',
    planPurchaseUnavailable: 'Bu abonelik mağazada henüz hazır değil.',
    planRestore: 'Satın almaları geri yükle',
    planCurrent: 'Mevcut Planınız',
    planRestoreDone: 'Satın almalar kontrol edildi.',
    planNames: {
      free: 'Ücretsiz',
      entry: 'Standart',
      mid: 'Elite',
      premium: 'Premium',
      team12: 'Paket 1',
      team25: 'Paket 2',
    },
    planDetails: {
      free: 'En fazla 2 çalışan. Yetki kutucukları kilitlidir. Reklamlıdır: her sayfada banner reklam ve geçişli reklam gösterilir.',
      entry: 'En fazla 2 çalışan. Seçilen çalışanlara yetki verilebilir. Ücretsiz plana göre daha az reklam içerir: banner reklam yoktur, geçişli reklam vardır.',
      mid: 'En fazla 5 çalışan. Seçilen çalışanlara esnek yetki verilebilir. Reklamlar yarı yarıya azalır: banner yalnızca 2. ve 4. sayfada gösterilir, geçişli reklam yoktur.',
      premium: 'Sınırsız çalışan. Seçilen çalışanlara tam esnek yetki verilebilir. Hiçbir reklam gösterilmez.',
      team12: 'Reklamsız. Patron satın alır; eklenen çalışanlar bu paketten yararlanır. 12 kişiye kadar her çalışana istenen yetki verilebilir.',
      team25: 'Reklamsız. Patron satın alır; eklenen çalışanlar bu paketten yararlanır. 25 kişiye kadar her çalışana istenen yetki verilebilir.',
    },
    themeSection: 'Tema / Arka Plan',
    themes: {
      midnight: 'Gece Mavisi (Premium Koyu)',
      amoled: 'Gece Siyahı (AMOLED)',
      slate: 'Yumuşak Slate',
      emerald: 'Zümrüt Yeşili',
      light: 'Açık Tema',
    },
    modeSection: 'Görünüm modu',
    modeSwitchLabel: 'Görünüm modu',
    bossMode: 'Yönetici / Patron',
    employeeMode: 'Çalışan',
    ownerAccessTitle: 'Yönetici hesabı ve davet',
    employeeAccessTitle: 'Çalışan kodu',
    signedInAs: 'Giriş yapılan hesap',
    signOut: 'Çıkış yap',
    signInTitle: 'Patron girişi',
    signInSubtitle: 'Ortak listenizi ve çalışan kodunuzu yönetmek için giriş yapın.',
    signUpTitle: 'Yeni patron hesabı',
    signUpSubtitle: 'Bir hesap oluşturun ve çalışanlarınıza kod verin.',
    email: 'E-posta',
    password: 'Şifre',
    passwordHint: 'En az 6 karakter',
    signInButton: 'Giriş yap',
    signUpButton: 'Hesap oluştur',
    signingIn: 'Giriş yapılıyor...',
    signingUp: 'Hesap oluşturuluyor...',
    switchToSignUp: 'Hesabınız yok mu? Hesap oluşturun',
    switchToSignIn: 'Zaten hesabınız var mı? Giriş yapın',
    authFieldsRequired: 'Lütfen e-posta ve şifre girin.',
    authEmailInvalid: 'Geçerli bir e-posta adresi girin.',
    passwordTooShort: 'Şifre en az 6 karakter olmalı.',
    invalidCredentials: 'E-posta veya şifre hatalı.',
    emailExists: 'Bu e-posta ile zaten bir hesap var.',
    authGenericError: 'İşlem tamamlanamadı. Lütfen tekrar deneyin.',
    authCodeSent: '6 haneli güvenlik kodu e-posta adresinize gönderildi.',
    authCode: 'Güvenlik kodu',
    authCodeIncomplete: 'Lütfen 6 haneli güvenlik kodunu eksiksiz girin',
    authCodeInvalid: 'Kod hatalı. E-postanıza gelen 6 haneli kodu girin.',
    authCodeExpired: 'Kodun süresi doldu. Lütfen yeni kod isteyin.',
    authConfirmCode: 'Kodu doğrula',
    authResendCode: 'Tekrar Kod Gönder',
    authSendingCode: 'Kod gönderiliyor...',
    authEmailSendFailed: 'Güvenlik kodu gönderilemedi. Lütfen tekrar deneyin.',
    authShowPassword: 'Şifreyi göster',
    authHidePassword: 'Şifreyi gizle',
    forgotPassword: 'Şifremi Unuttum',
    forgotPasswordSent: 'Şifre sıfırlama kodu gönderildi',
    resetLinkFailed: 'Şifre sıfırlama kodu gönderilemedi. Lütfen tekrar deneyin.',
    resetPasswordOpen: 'Şifreyi sıfırla',
    forgotPasswordMissing: 'Bu e-posta ile bir hesap bulunamadı.',
    resetPasswordTitle: 'Yeni şifre belirle',
    resetPasswordSubtitle: 'Yeni şifrenizi yazın.',
    resetPasswordButton: 'Şifreyi güncelle',
    resetPasswordSuccess: 'Şifreniz güncellendi. Giriş yapabilirsiniz.',
    resetPasswordInvalid: 'Doğrulama kodu geçersiz veya süresi dolmuş.',
    passwordReused: 'Lütfen daha önce kullanmadığınız farklı bir şifre girin',
    inviteTitle: 'Çalışan eşleştirme kodu',
    inviteSubtitle:
      'Bu 10 haneli kodu çalışanınızla paylaşın. Çalışan, uygulamada Çalışan moduna geçip kodu yazarak ortak listeye bağlanır.',
    inviteLoadError: 'Eşleştirme kodu hazırlanamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.',
    copyLink: 'Kodu kopyala',
    copied: 'Kopyalandı',
    regenerateLink: 'Yeni kod oluştur',
    regenerateHint: 'Eski kod çalışmayı durdurur. Daha önce bağlanan cihazların yeniden kod girmesi gerekir.',
    regenerating: 'Oluşturuluyor...',
    connectTitle: 'Yönetici koduyla eşleşin',
    connectSubtitle: 'Yöneticinizden aldığınız 10 haneli kodu yazın.',
    connectPlaceholder: '10 haneli kod',
    connectButton: 'Eşleş',
    connectedNote: 'Yöneticinizin ortak listesine bağlısınız.',
    disconnect: 'Kodu kaldır',
    invalidLink: 'Kod 10 haneli olmalıdır.',
    inviteInvalid: 'Bu kod geçerli değil. Yöneticinizden yeni bir kod isteyin.',
    inviteRateLimited: 'Çok fazla deneme yapıldı. Bir süre sonra yeniden deneyin.',
    joinPending: 'Yönetici onayı bekleniyor...',
    joinRejected: 'Yönetici katılım isteğinizi reddetti.',
    joinApprove: 'Çalışan Ekle',
    joinReject: 'Reddet',
    joinRequestsTitle: 'Katılım istekleri',
    joinNameRequired: 'Eşleşmeden önce adınızı yazın.',
    liveNote: 'Liste otomatik olarak güncellenir.',
    workspaceLoading: 'Liste hazırlanıyor...',
    noAccessTitle: 'Henüz bağlı değilsiniz',
    noAccessText:
      'Ayarlar menüsünden yönetici olarak giriş yapın veya çalışan olarak 10 haneli kodu yazın.',
    openSettings: 'Ayarları aç',
    deleteAccount: 'Hesabı Sil',
    deleteAccountConfirm: 'Bu işlem geri alınamaz. Hesabınız ve tüm verileriniz kalıcı olarak silinir.',
    passwordInvalid: 'Şifre hatalı',
    pageList: 'Eksik Listesi',
    pageOrders: 'Eski Siparişlerim',
    pageReturns: 'İade Edilecekler',
    dotsLabel: 'Sayfa seçimi',
    ordersTitle: 'Eski Siparişlerim / Şablonlar',
    ordersSubtitle: 'Her gün eklenen ürünler tek bir sipariş paketi olarak burada saklanır.',
    orderTitle: (date) => `${date} Siparişi`,
    inspectOrder: 'İncele',
    repeatOrder: 'Kopyala / Tekrar Sipariş Ver',
    ordersEmptyTitle: 'Henüz geçmiş sipariş yok',
    ordersEmptyText: 'Ürün eklediğiniz her gün otomatik olarak burada bir sipariş paketi oluşur.',
    orderCopied: (count) => `${count} ürün bugünkü listeye eklendi.`,
    ordersLoadError: 'Siparişler yüklenemedi. Lütfen tekrar deneyin.',
    orderCopyError: 'Sipariş listeye aktarılamadı. Lütfen tekrar deneyin.',
    photoAdd: 'Fotoğraf ekle',
    photoChange: 'Fotoğrafı değiştir',
    photoRemove: 'Fotoğrafı kaldır',
    photoPreview: 'Ürün fotoğrafı',
    photoError: 'Fotoğraf okunamadı. Başka bir fotoğraf deneyin.',
    photoTooLarge: 'Fotoğraf çok büyük. Daha küçük bir fotoğraf seçin.',
    voiceStart: 'Sesle ekle',
    voiceStop: 'Dinlemeyi durdur',
    voiceUnsupported: 'Bu tarayıcı sesli girişi desteklemiyor',
    voiceListening: 'Dinleniyor... Örn: "Un yirmi koli"',
    voiceNotHeard: 'Ses algılanamadı, lütfen tekrar deneyin.',
    adBanner: 'Reklam',
    voiceNotUnderstood: 'Ürün adı veya miktar anlaşılamadı. Tekrar deneyin.',
    offlineTitle: 'İnternet bağlantısı yok',
    offlineBody: 'Reklamlar ve veriler için internet gerekli. Bağlantı açılmadan uygulamaya girilemez.',
    addTitle: 'Yeni ürün ekle',
    addSubtitle: 'Eksik olan ürünü, miktarını ve birimini girin.',
    productName: 'Ürün adı',
    productNamePlaceholder: 'Örn. Un, Süt, Deterjan',
    quantity: 'Miktar',
    unit: 'Birim',
    units: { piece: 'Adet', case: 'Koli', kilogram: 'Kilogram' },
    addButton: 'Listeye ekle',
    adding: 'Ekleniyor...',
    listTitle: 'Eksik Listesi',
    listSubtitle: 'Sipariş vermeniz gereken ürünler',
    itemCount: (count) => `${count} ürün`,
    emptyTitle: 'Eksik ürün yok',
    emptyText: 'Listeniz şu an boş. Yukarıdan ürün ekleyerek başlayın.',
    loading: 'Yükleniyor...',
    increase: 'Artır',
    decrease: 'Azalt',
    deleteItem: 'Ürünü sil',
    nameRequired: 'Lütfen ürün adı girin.',
    quantityInvalid: 'Miktar 1 veya daha büyük olmalı.',
    loadError: 'Liste yüklenemedi. Lütfen tekrar deneyin.',
    saveError: 'Kaydedilemedi. Lütfen tekrar deneyin.',
    deleteError: 'Ürün silinemedi. Lütfen tekrar deneyin.',
    retry: 'Tekrar dene',
    dismiss: 'Kapat',
    pageFeedback: 'Geri Bildirim',
    placeOrder: 'Sipariş Ver',
    placeOrderConfirmTitle: 'Sipariş verilsin mi?',
    placeOrderConfirmText: 'Listedeki ürünler bugünün siparişine taşınacak ve liste boşalacak.',
    placeOrderConfirmYes: 'Evet, sipariş ver',
    placeOrderSuccess: (count) => `${count} ürünlük sipariş oluşturuldu.`,
    placeOrderEmpty: 'Sipariş vermek için listeye en az bir ürün ekleyin.',
    placeOrderError: 'Sipariş oluşturulamadı. Lütfen tekrar deneyin.',
    cancel: 'Vazgeç',
    statusLabel: 'Durum',
    statusOrdered: 'Sipariş Beklemede',
    statusReceived: 'Teslim Alındı',
    deleteOrder: 'Sil',
    deleteOrderConfirm: 'Bu sipariş kalıcı olarak silinsin mi?',
    deleteOrderError: 'Sipariş silinemedi. Lütfen tekrar deneyin.',
    statusError: 'Durum güncellenemedi. Lütfen tekrar deneyin.',
    inspectHide: 'Gizle',
    copyConflictTitle: 'Bazı ürünler listede zaten var',
    copyConflictText: (count) => `${count} ürün mevcut listede bulunuyor. Miktarları nasıl güncellemek istersiniz?`,
    copyModeAdd: 'Miktarları topla',
    copyModeAddHint: 'Mevcut miktarın üzerine ekler.',
    copyModeReplace: 'Miktarları değiştir',
    copyModeReplaceHint: 'Mevcut miktarın yerine sipariş miktarını yazar.',
    returnButton: 'Eksik Geldi',
    returnTitle: 'Eksik gelen ürünleri seçin',
    returnSubtitle: 'Seçilen ürünler canlı eksik listesine geri eklenir.',
    returnPageTitle: 'İade edilecekler',
    returnPageSubtitle: 'Tedarikçiye geri gönderilecek ürünleri girin.',
    returnListTitle: 'İade listesi',
    returnListSubtitle: 'Geri gönderilecek ürünler',
    returnEmptyTitle: 'İade edilecek ürün yok',
    quickAccess: 'Hızlı erişim',
    quickAccessTitle: 'Hızlı erişim',
    suppliersCardTitle: 'Tedarikçiler',
    suppliersCardText: 'Tedarikçilerinizi ekleyin, düzenleyin ve yönetin.',
    suppliersTitle: 'Tedarikçiler',
    supplierNew: 'Yeni tedarikçi',
    supplierNewTitle: 'Yeni tedarikçi',
    supplierEditTitle: 'Tedarikçiyi düzenle',
    supplierEmptyTitle: 'Henüz tedarikçi yok',
    supplierEmptyText: 'Yeni tedarikçi ekleyerek başlayın.',
    supplierName: 'Tedarikçi adı',
    supplierPhone: 'Telefon',
    supplierEmail: 'E-posta (isteğe bağlı)',
    supplierNotes: 'Notlar',
    supplierNameRequired: 'Tedarikçi adı gerekli.',
    supplierPhoneInvalid: 'Geçerli bir telefon numarası girin.',
    supplierEmailInvalid: 'Geçerli bir e-posta adresi girin.',
    supplierSave: 'Kaydet',
    supplierSaving: 'Kaydediliyor...',
    supplierCancel: 'Vazgeç',
    supplierDeleteConfirm: 'Bu tedarikçi silinsin mi?',
    supplierDeleteYes: 'Evet, sil',
    supplierDeleteError: 'Tedarikçi silinemedi. Lütfen tekrar deneyin.',
    supplierEditAction: 'Düzenle',
    supplierDeleteAction: 'Tedarikçiyi sil',
    backAction: 'Geri',
    returnEmptyText: 'Listeniz boş. Yukarıdan ürün ekleyerek başlayın.',
    returnSubmit: (count) => (count > 0 ? `Seçilenleri Eksik Listesine Gönder (${count})` : 'Seçilenleri Eksik Listesine Gönder'),
    returnSuccess: (count) => `${count} ürün eksik listesine eklendi.`,
    returnError: 'Ürünler eksik listesine eklenemedi. Lütfen tekrar deneyin.',
    returnNothing: 'Önce en az bir ürün seçin.',
    returnedBadge: 'Eksik geldi',
    feedbackTitle: 'Geliştiriciye Geri Bildirim Ver',
    feedbackSubtitle: 'Bir sorun, fikir ya da istek yazın. Mikrofonla konuşarak da yazabilir, fotoğraf ekleyebilirsiniz.',
    feedbackPlaceholder: 'Mesajınızı buraya yazın...',
    feedbackSubmit: 'Geri bildirimi gönder',
    feedbackSending: 'Gönderiliyor...',
    feedbackSuccess: 'Teşekkürler! Geri bildiriminiz kaydedildi.',
    feedbackError: 'Geri bildirim gönderilemedi. Lütfen tekrar deneyin.',
    feedbackEmpty: 'Yazın veya fotoğraf ekleyin.',
    feedbackEmailSubject: 'Nomiss - Geliştiriciye Geri Bildirim',
    actorOwner: 'Patron',
    actorEmployee: 'Çalışan',
    employeeNameLabel: 'Adınız',
    employeeNameHint: 'Yaptığınız işlemlerde bu isim görünür.',
    activityButton: 'Bildirimler ve işlem geçmişi',
    activityTitle: 'İşlem geçmişi',
    activityEmpty: 'Henüz kayıtlı işlem yok.',
    activityNew: 'Yeni',
    activityLoadError: 'İşlem geçmişi yüklenemedi.',
    activityMessages: {
      item_added: ({ actor, subject, quantity }) => `${actor} "${subject}" ürününü ${quantity} miktarıyla ekledi.`,
      item_removed: ({ actor, subject }) => `${actor} "${subject}" ürününü sildi.`,
      item_quantity_changed: ({ actor, subject, quantity }) => `${actor} "${subject}" miktarını ${quantity} olarak değiştirdi.`,
      list_shared: ({ actor, subject }) =>
        subject ? `${actor} eksik listeyi ${subject} ile paylaştı.` : `${actor} eksik listeyi dışa aktardı.`,
      order_placed: ({ actor, quantity }) => `${actor} ${quantity} ürünlük sipariş verdi.`,
      order_received: ({ actor }) => `${actor} siparişi teslim alındı olarak işaretledi.`,
      order_deleted: ({ actor, subject }) => `${actor} ${subject} tarihli siparişi sildi.`,
      order_returned: ({ actor, quantity }) => `${actor} ${quantity} ürünü eksik geldi olarak işaretledi.`,
      return_added: ({ actor, subject, quantity }) => `${actor} "${subject}" ürününü (${quantity}) iade listesine ekledi.`,
      return_removed: ({ actor, subject }) => `${actor} "${subject}" ürününü iade listesinden çıkardı.`,
      supplier_saved: ({ actor, subject }) => `${actor} "${subject}" tedarikçisini kaydetti.`,
      supplier_removed: ({ actor, subject }) => `${actor} "${subject}" tedarikçisini sildi.`,
      stock_saved: ({ actor, subject, quantity }) => `${actor} "${subject}" stok ürününü ${quantity} miktarıyla kaydetti.`,
      stock_removed: ({ actor, subject }) => `${actor} "${subject}" stok ürününü sildi.`,
      brand_saved: ({ actor, subject }) => `${actor} "${subject}" markasını kaydetti.`,
      brand_removed: ({ actor, subject }) => `${actor} "${subject}" markasını sildi.`,
    },
    shareButton: 'Paylaş',
    shareTitle: 'Eksik listeyi paylaş',
    shareNative: 'Telefonla paylaş',
    shareNativeHint: 'Telefonunuzdaki paylaşım menüsünü açar.',
    shareWhatsapp: 'WhatsApp ile gönder',
    shareWhatsappHint: 'Listeyi WhatsApp üzerinden istediğiniz kişiye iletin.',
    shareSupplier: 'Tedarikçiye gönder',
    shareSupplierHint: 'Kayıtlı bir tedarikçiyi seçip listeyi doğrudan ona gönderin.',
    shareSupplierPick: 'Tedarikçi seçin',
    shareSupplierNoContact: 'Bu tedarikçinin telefon ya da e-posta bilgisi yok.',
    shareSupplierEmpty: 'Önce Tedarikçiler bölümünden tedarikçi ekleyin.',
    shareReturnTitle: 'İade listesini paylaş',
    shareReturnHeader: (date) => `İade Listesi - ${date}`,
    shareBrand: 'Marka sorumlusuna gönder',
    shareBrandHint: 'Kayıtlı bir marka sorumlusunu seçip listeyi doğrudan ona gönderin.',
    shareBrandPick: 'Marka sorumlusu seçin',
    shareBrandNoContact: 'Bu marka sorumlusunun telefon ya da e-posta bilgisi yok.',
    shareBrandEmpty: 'Önce Markalar bölümünden marka sorumlusu ekleyin.',
    shareCopied: 'Liste panoya kopyalandı.',
    shareFailed: 'Liste paylaşılamadı. Lütfen tekrar deneyin.',
    back: 'Geri',
    shareHeader: (date) => `Eksik Listesi - ${date}`,
    productsCardTitle: 'Ürünler',
    productsCardText: 'İşletmenizin fotoğraf ve barkodla kayıtlı ürün kataloğu.',
    productsTitle: 'Ürünler',
    productsSubtitle: 'Kayıtlı ürünleri tek dokunuşla eksik ve iade listelerine ekleyin.',
    productNew: 'Yeni ürün',
    productNewTitle: 'Yeni ürün',
    productEditTitle: 'Ürünü düzenle',
    productEmptyTitle: 'Henüz ürün yok',
    productEmptyText: 'Ürünleri patron buradan ekler. Kayıtlı ürünler eksik ve iade listelerine hızla eklenebilir.',
    productBarcode: 'Barkod numarası',
    productBarcodeHint: 'İsteğe bağlı. Aynı barkod iki ürüne kaydedilemez.',
    productBarcodeTaken: 'Bu barkod numarası başka bir üründe kayıtlı.',
    productSave: 'Kaydet',
    productSaving: 'Kaydediliyor...',
    productEditAction: 'Düzenle',
    productDeleteAction: 'Sil',
    productDeleteConfirm: 'Bu ürün silinsin mi?',
    productDeleteError: 'Ürün silinemedi. Lütfen tekrar deneyin.',
    productReadOnlyHint: 'Ürünleri yalnızca patron ekleyebilir veya düzenleyebilir.',
    productPickerButton: 'Ürünlerden seç',
    productPickerTitle: 'Ürün seçin',
    productPickerSearch: 'İsim veya barkod ile ara',
    productPickerNoMatch: 'Aramanıza uyan ürün yok.',
    productPickerEmpty: 'Henüz kayıtlı ürün yok. Ürünler bölümünden ekleyebilirsiniz.',
    productPickerChoose: 'Miktar ve birim seçin',
    productPickerAdd: 'Listeye ekle',
    productPickerAdding: 'Ekleniyor...',
    employeesCardTitle: 'Çalışanlarım',
    employeesCardText: 'Bağlı çalışanlarınızı görün ve eşleştirme kodunu yönetin.',
    employeesTitle: 'Çalışanlarım',
    employeesListTitle: 'Bağlı çalışanlar',
    employeesEmptyTitle: 'Henüz bağlı çalışan yok',
    employeesEmptyText: 'Aşağıdaki 10 haneli kodu çalışanlarınızla paylaşın. Kodu giren çalışanlar burada listelenir.',
    employeesSearch: 'Çalışan ara',
    employeesNoMatch: 'Aramanıza uyan çalışan yok.',
    employeeLastSeen: (time) => `Son görülme: ${time}`,
    employeeRemoveAction: 'Çalışanı çıkar',
    employeeRemoveConfirm: 'Bu çalışan listeden çıkarılsın mı?',
    accessViewOnly: 'Yalnızca izleme ve takip',
    accessViewOnlyHint: 'Listeleri görür. Ekleme, düzenleme, silme ve onay yapamaz.',
    itemLastAdded: (actor, time) => `${actor} tarafından eklendi · ${time}`,
    itemLastChanged: (actor, time) => `${actor} tarafından miktarı değiştirildi · ${time}`,
    orderMissingWarning: 'Bu siparişte eksik gelen ürün var',
    orderStatusStamp: (actor, time) => `${actor} durumunu güncelledi · ${time}`,
    supplierReadOnlyHint: 'Tedarikçileri yalnızca patron ekleyebilir, düzenleyebilir veya silebilir.',
    stockCardTitle: 'Stok Takibi',
    stockCardText: 'Ürün adı, miktar ve birim ile stok takibi yapın.',
    stocksTitle: 'Stok Takibi',
    stockNew: 'Yeni ürün',
    stockNewTitle: 'Yeni ürün',
    stockEditTitle: 'Ürünü düzenle',
    stockEmptyTitle: 'Henüz stok ürünü yok',
    stockEmptyText: 'Ürün adı, miktar ve birim ekleyerek başlayın.',
    stockName: 'Ürün adı',
    stockQuantity: 'Miktar',
    stockUnit: 'Birim',
    stockNameRequired: 'Ürün adı gerekli.',
    stockQuantityInvalid: 'Miktar 1 veya daha büyük bir tam sayı olmalı.',
    stockSave: 'Kaydet',
    stockSaving: 'Kaydediliyor...',
    stockCancel: 'Vazgeç',
    stockDeleteConfirm: 'Bu ürün silinsin mi?',
    stockDeleteYes: 'Evet, sil',
    stockDeleteError: 'Ürün silinemedi. Lütfen tekrar deneyin.',
    stockEditAction: 'Düzenle',
    stockDeleteAction: 'Ürünü sil',
    stockReadOnlyHint: 'Stok takibini yalnızca patron ekleyebilir, düzenleyebilir veya silebilir.',
    brandCardTitle: 'Markalar',
    brandCardText: 'Markaları, yetkililerini ve iletişim bilgilerini yönetin.',
    brandsTitle: 'Markalar',
    brandNew: 'Yeni marka',
    brandNewTitle: 'Yeni marka',
    brandEditTitle: 'Markayı düzenle',
    brandEmptyTitle: 'Henüz marka yok',
    brandEmptyText: 'Marka adı, yetkili, telefon ve e-posta ekleyerek başlayın.',
    brandName: 'Marka adı',
    brandContact: 'Yetkili / sorumlu',
    brandPhone: 'Telefon',
    brandEmail: 'E-posta',
    brandNameRequired: 'Marka adı gerekli.',
    brandEmailInvalid: 'Geçerli bir e-posta adresi girin.',
    brandSave: 'Kaydet',
    brandSaving: 'Kaydediliyor...',
    brandCancel: 'Vazgeç',
    brandDeleteConfirm: 'Bu marka silinsin mi?',
    brandDeleteYes: 'Evet, sil',
    brandDeleteError: 'Marka silinemedi. Lütfen tekrar deneyin.',
    brandEditAction: 'Düzenle',
    brandDeleteAction: 'Markayı sil',
    brandReadOnlyHint: 'Markaları yalnızca patron ekleyebilir, düzenleyebilir veya silebilir.',
    purchasesCardTitle: 'Alışlar',
    purchasesCardText: 'Fatura fotoğrafı veya PDF yükleyin; birim fiyat, miktar ve zam oranını görün.',
    purchasesTitle: 'Alışlar',
    purchasesUpload: 'Fatura yükle',
    purchasesScanning: 'Fatura taranıyor...',
    purchasesEmptyTitle: 'Henüz alış kaydı yok',
    purchasesEmptyText: 'PDF veya JPG/PNG yükleyerek ürün adı, birim alış fiyatı ve miktarı çıkarın.',
    purchasesName: 'Ürün',
    purchasesQuantity: 'Miktar',
    purchasesPrice: 'Birim alış fiyatı',
    purchasesChange: 'Değişim',
    purchasesFirst: 'İlk fiyat',
    purchasesPrevious: 'Önceki alış',
    purchasesSave: 'Kaydet',
    purchasesSaving: 'Kaydediliyor...',
    purchasesCancel: 'Vazgeç',
    purchasesNoLines: 'Bu dosyada ürün satırı bulunamadı.',
    purchasesReadError: 'Dosya okunamadı. PDF veya JPG/PNG deneyin.',
    purchasesTooLarge: 'Dosya çok büyük. 12 MB altı bir fatura seçin.',
    purchasesChartTitle: 'Fiyat geçmişi',
    purchasesChartPick: 'Ürün seçin',
    purchasesChartEmpty: 'Çizgi grafik için aynı üründen en az iki alış gerekir.',
    purchasesCompareTitle: 'Fiyat karşılaştırması',
    purchasesReadOnlyHint: 'Alış faturası yalnızca patron yükleyebilir.',
    purchasesDeleteAction: 'Alış kaydını sil',
    purchasesDeleteConfirm: 'Bu alış kaydı silinsin mi?',
    purchasesDeleteYes: 'Evet, sil',
    purchasesAddLine: 'Satır ekle',
    purchasesPriceRequired: 'Birim fiyatı girin.',
  },
  en: {
    appName: 'Nomiss',
    tagline: 'Track everything you are running low on in one list',
    settings: 'Settings',
    languageSection: 'Language',
    languageToggleLabel: 'Language options',
    languageSearch: 'Search languages',
    languageNoMatch: 'No languages match your search.',
    planSection: 'Subscription plan',
    planIndividual: 'Individual',
    planCorporate: 'Business',
    planUpgrade: 'Your plan is not enough. Please go to Settings and upgrade your plan.',
    planPurchaseFailed: 'The purchase could not be completed. Please try again.',
    planPurchaseUnavailable: 'This subscription is not available in the store yet.',
    planRestore: 'Restore purchases',
    planCurrent: 'Your current plan',
    planRestoreDone: 'Purchases were checked.',
    planNames: {
      free: 'Free',
      entry: 'Standard',
      mid: 'Elite',
      premium: 'Premium',
      team12: 'Package 1',
      team25: 'Package 2',
    },
    planDetails: {
      free: 'Up to 2 employees. Permission checkboxes stay locked. Includes ads: a banner on every page and interstitial ads.',
      entry: 'Up to 2 employees. Permissions can be granted to selected employees. Fewer ads than the free plan: no banner, but interstitial ads remain.',
      mid: 'Up to 5 employees. Flexible permissions can be granted to selected employees. Ads are cut in half: a banner only on pages 2 and 4, and no interstitial ads.',
      premium: 'Unlimited employees. Full flexible permissions can be granted to selected employees. No ads are shown.',
      team12: 'Ad-free. The owner buys it and added employees use it. Any permission can be given to any of up to 12 people.',
      team25: 'Ad-free. The owner buys it and added employees use it. Any permission can be given to any of up to 25 people.',
    },
    themeSection: 'Theme / Background',
    themes: {
      midnight: 'Midnight Blue (Premium Dark)',
      amoled: 'Pure Black (AMOLED)',
      slate: 'Soft Slate',
      emerald: 'Emerald Green',
      light: 'Light Theme',
    },
    modeSection: 'View mode',
    modeSwitchLabel: 'View mode',
    bossMode: 'Owner / Manager',
    employeeMode: 'Employee',
    ownerAccessTitle: 'Owner account and invite',
    employeeAccessTitle: 'Employee code',
    signedInAs: 'Signed in as',
    signOut: 'Sign out',
    signInTitle: 'Owner sign in',
    signInSubtitle: 'Sign in to manage your shared list and employee code.',
    signUpTitle: 'Create an owner account',
    signUpSubtitle: 'Create an account and give your employees a code.',
    email: 'Email',
    password: 'Password',
    passwordHint: 'At least 6 characters',
    signInButton: 'Sign in',
    signUpButton: 'Create account',
    signingIn: 'Signing in...',
    signingUp: 'Creating account...',
    switchToSignUp: "Don't have an account? Create one",
    switchToSignIn: 'Already have an account? Sign in',
    authFieldsRequired: 'Please enter your email and password.',
    authEmailInvalid: 'Enter a valid email address.',
    passwordTooShort: 'Password must be at least 6 characters.',
    invalidCredentials: 'Incorrect email or password.',
    emailExists: 'An account with this email already exists.',
    authGenericError: 'The request could not be completed. Please try again.',
    authCodeSent: 'A 6-digit security code was sent to your email.',
    authCode: 'Security code',
    authCodeIncomplete: 'Please enter the full 6-digit security code.',
    authCodeInvalid: 'Incorrect code. Enter the 6-digit code from your email.',
    authCodeExpired: 'The code has expired. Please request a new code.',
    authConfirmCode: 'Verify code',
    authResendCode: 'Resend code',
    authSendingCode: 'Sending code...',
    authEmailSendFailed: 'The security code could not be sent. Please try again.',
    authShowPassword: 'Show password',
    authHidePassword: 'Hide password',
    forgotPassword: 'Forgot password',
    forgotPasswordSent: 'Password reset code sent',
    resetLinkFailed: 'The password reset code could not be sent. Please try again.',
    resetPasswordOpen: 'Reset password',
    forgotPasswordMissing: 'No account was found for this email.',
    resetPasswordTitle: 'Choose a new password',
    resetPasswordSubtitle: 'Enter your new password.',
    resetPasswordButton: 'Update password',
    resetPasswordSuccess: 'Your password was updated. You can sign in.',
    resetPasswordInvalid: 'The verification code is invalid or has expired.',
    passwordReused: 'Please choose a different password you have not used before.',
    inviteTitle: 'Employee pairing code',
    inviteSubtitle:
      'Share this 10-digit code with your employee. In the app they switch to Employee mode and enter the code to join the shared list.',
    inviteLoadError: 'The pairing code could not be prepared. Check your connection and try again.',
    copyLink: 'Copy code',
    copied: 'Copied',
    regenerateLink: 'Create new code',
    regenerateHint: 'The old code stops working. Devices that already joined must enter the new code.',
    regenerating: 'Creating...',
    connectTitle: 'Pair with your manager’s code',
    connectSubtitle: 'Enter the 10-digit code from your manager.',
    connectPlaceholder: '10-digit code',
    connectButton: 'Pair',
    connectedNote: 'You are connected to your manager’s shared list.',
    disconnect: 'Remove code',
    invalidLink: 'The code must be 10 digits.',
    inviteInvalid: 'This code is not valid. Ask your manager for a new one.',
    inviteRateLimited: 'Too many attempts. Try again later.',
    joinPending: 'Waiting for manager approval...',
    joinRejected: 'Your manager rejected the request.',
    joinApprove: 'Add employee',
    joinReject: 'Reject',
    joinRequestsTitle: 'Join requests',
    joinNameRequired: 'Enter your name before pairing.',
    liveNote: 'The list updates automatically.',
    workspaceLoading: 'Preparing the list...',
    noAccessTitle: 'Not connected yet',
    noAccessText:
      'Open Settings to sign in as an owner or enter your 10-digit employee code.',
    openSettings: 'Open settings',
    deleteAccount: 'Delete Account',
    deleteAccountConfirm: 'This cannot be undone. Your account and all of your data will be permanently deleted.',
    passwordInvalid: 'Incorrect password.',
    pageList: 'Missing List',
    pageOrders: 'Past Orders',
    pageReturns: 'Items to Return',
    dotsLabel: 'Page selection',
    ordersTitle: 'Past Orders / Templates',
    ordersSubtitle: 'Products added each day are kept here as one order package.',
    orderTitle: (date) => `Order of ${date}`,
    inspectOrder: 'View',
    repeatOrder: 'Copy / Order again',
    ordersEmptyTitle: 'No past orders yet',
    ordersEmptyText: 'Each day you add products, an order package is created here automatically.',
    orderCopied: (count) => `${count} ${count === 1 ? 'item' : 'items'} added to today's list.`,
    ordersLoadError: 'The orders could not be loaded. Please try again.',
    orderCopyError: 'The order could not be copied to the list. Please try again.',
    photoAdd: 'Add photo',
    photoChange: 'Change photo',
    photoRemove: 'Remove photo',
    photoPreview: 'Product photo',
    photoError: 'The photo could not be read. Try another one.',
    photoTooLarge: 'The photo is too large. Choose a smaller one.',
    voiceStart: 'Add by voice',
    voiceStop: 'Stop listening',
    voiceUnsupported: 'This browser does not support voice input',
    voiceListening: 'Listening... e.g. "Flour twenty cases"',
    voiceNotHeard: 'No speech was heard. Please try again.',
    adBanner: 'Ad',
    voiceNotUnderstood: 'Could not understand a product name or amount. Try again.',
    offlineTitle: 'No internet connection',
    offlineBody: 'Internet is required for ads and data. The app stays closed until the connection is on.',
    addTitle: 'Add a product',
    addSubtitle: 'Enter the product you are missing, its amount and unit.',
    productName: 'Product name',
    productNamePlaceholder: 'e.g. Flour, Milk, Detergent',
    quantity: 'Quantity',
    unit: 'Unit',
    units: { piece: 'Piece', case: 'Case', kilogram: 'Kilogram' },
    addButton: 'Add to list',
    adding: 'Adding...',
    listTitle: 'Missing List',
    listSubtitle: 'Products you need to order',
    itemCount: (count) => `${count} ${count === 1 ? 'item' : 'items'}`,
    emptyTitle: 'Nothing is missing',
    emptyText: 'Your list is empty. Add a product above to get started.',
    loading: 'Loading...',
    increase: 'Increase',
    decrease: 'Decrease',
    deleteItem: 'Delete item',
    nameRequired: 'Please enter a product name.',
    quantityInvalid: 'Quantity must be 1 or more.',
    loadError: 'The list could not be loaded. Please try again.',
    saveError: 'Could not save. Please try again.',
    deleteError: 'The item could not be deleted. Please try again.',
    retry: 'Try again',
    dismiss: 'Dismiss',
    pageFeedback: 'Feedback',
    placeOrder: 'Place order',
    placeOrderConfirmTitle: 'Place this order?',
    placeOrderConfirmText: "The products on the list will move into today's order and the list will be cleared.",
    placeOrderConfirmYes: 'Yes, place order',
    placeOrderSuccess: (count) => `Order created with ${count} ${count === 1 ? 'item' : 'items'}.`,
    placeOrderEmpty: 'Add at least one product to the list before placing an order.',
    placeOrderError: 'The order could not be created. Please try again.',
    cancel: 'Cancel',
    statusLabel: 'Status',
    statusOrdered: 'Pending',
    statusReceived: 'Received',
    deleteOrder: 'Delete',
    deleteOrderConfirm: 'Permanently delete this order?',
    deleteOrderError: 'The order could not be deleted. Please try again.',
    statusError: 'The status could not be updated. Please try again.',
    inspectHide: 'Hide',
    copyConflictTitle: 'Some products are already on the list',
    copyConflictText: (count) => `${count} ${count === 1 ? 'product is' : 'products are'} already on the list. How should the amounts be updated?`,
    copyModeAdd: 'Add amounts',
    copyModeAddHint: 'Adds to the current amount.',
    copyModeReplace: 'Replace amounts',
    copyModeReplaceHint: 'Sets the amount to the order quantity.',
    returnButton: 'Missing on delivery',
    returnTitle: 'Select the items that did not arrive',
    returnSubtitle: 'Selected items go back onto the live missing list.',
    returnPageTitle: 'Items to return',
    returnPageSubtitle: 'Enter the products to send back to the supplier.',
    returnListTitle: 'Return list',
    returnListSubtitle: 'Products waiting to be returned',
    returnEmptyTitle: 'Nothing to return',
    quickAccess: 'Quick access',
    quickAccessTitle: 'Quick access',
    suppliersCardTitle: 'Suppliers',
    suppliersCardText: 'Add, edit and manage your suppliers.',
    suppliersTitle: 'Suppliers',
    supplierNew: 'New supplier',
    supplierNewTitle: 'New supplier',
    supplierEditTitle: 'Edit supplier',
    supplierEmptyTitle: 'No suppliers yet',
    supplierEmptyText: 'Add your first supplier to get started.',
    supplierName: 'Supplier name',
    supplierPhone: 'Phone',
    supplierEmail: 'Email (optional)',
    supplierNotes: 'Notes',
    supplierNameRequired: 'Supplier name is required.',
    supplierPhoneInvalid: 'Enter a valid phone number.',
    supplierEmailInvalid: 'Enter a valid email address.',
    supplierSave: 'Save',
    supplierSaving: 'Saving...',
    supplierCancel: 'Cancel',
    supplierDeleteConfirm: 'Delete this supplier?',
    supplierDeleteYes: 'Yes, delete',
    supplierDeleteError: 'The supplier could not be deleted. Please try again.',
    supplierEditAction: 'Edit',
    supplierDeleteAction: 'Delete supplier',
    backAction: 'Back',
    returnEmptyText: 'Your list is empty. Add a product above to get started.',
    returnSubmit: (count) => (count > 0 ? `Send selected to missing list (${count})` : 'Send selected to missing list'),
    returnSuccess: (count) => `${count} ${count === 1 ? 'item' : 'items'} added to the missing list.`,
    returnError: 'The items could not be added to the missing list. Please try again.',
    returnNothing: 'Select at least one item first.',
    returnedBadge: 'Missing on delivery',
    feedbackTitle: 'Give feedback to the developer',
    feedbackSubtitle: 'Write a problem, idea or request. You can also dictate it with the microphone or add a photo.',
    feedbackPlaceholder: 'Write your message here...',
    feedbackSubmit: 'Send feedback',
    feedbackSending: 'Sending...',
    feedbackSuccess: 'Thank you! Your feedback has been saved.',
    feedbackError: 'The feedback could not be sent. Please try again.',
    feedbackEmpty: 'Write something or add a photo.',
    feedbackEmailSubject: 'Nomiss - Feedback for the developer',
    actorOwner: 'Owner',
    actorEmployee: 'Employee',
    employeeNameLabel: 'Your name',
    employeeNameHint: 'This name appears on the actions you take.',
    activityButton: 'Notifications and history',
    activityTitle: 'Activity history',
    activityEmpty: 'No activity recorded yet.',
    activityNew: 'New',
    activityLoadError: 'The activity history could not be loaded.',
    activityMessages: {
      item_added: ({ actor, subject, quantity }) => `${actor} added "${subject}" (${quantity}).`,
      item_removed: ({ actor, subject }) => `${actor} deleted "${subject}".`,
      item_quantity_changed: ({ actor, subject, quantity }) => `${actor} changed "${subject}" to ${quantity}.`,
      list_shared: ({ actor, subject }) =>
        subject ? `${actor} shared the missing list with ${subject}.` : `${actor} exported the missing list.`,
      order_placed: ({ actor, quantity }) => `${actor} placed an order with ${quantity} items.`,
      order_received: ({ actor }) => `${actor} marked the order as received.`,
      order_deleted: ({ actor, subject }) => `${actor} deleted the order of ${subject}.`,
      order_returned: ({ actor, quantity }) => `${actor} marked ${quantity} items as missing on delivery.`,
      return_added: ({ actor, subject, quantity }) => `${actor} added "${subject}" (${quantity}) to the return list.`,
      return_removed: ({ actor, subject }) => `${actor} removed "${subject}" from the return list.`,
      supplier_saved: ({ actor, subject }) => `${actor} saved the supplier "${subject}".`,
      supplier_removed: ({ actor, subject }) => `${actor} deleted the supplier "${subject}".`,
      stock_saved: ({ actor, subject, quantity }) => `${actor} saved the stock item "${subject}" with quantity ${quantity}.`,
      stock_removed: ({ actor, subject }) => `${actor} deleted the stock item "${subject}".`,
      brand_saved: ({ actor, subject }) => `${actor} saved the brand "${subject}".`,
      brand_removed: ({ actor, subject }) => `${actor} deleted the brand "${subject}".`,
    },
    shareButton: 'Share',
    shareTitle: 'Share the missing list',
    shareNative: 'Share with phone',
    shareNativeHint: 'Opens the share menu on your phone.',
    shareWhatsapp: 'Send via WhatsApp',
    shareWhatsappHint: 'Send the list to anyone through WhatsApp.',
    shareSupplier: 'Send to a supplier',
    shareSupplierHint: 'Pick a saved supplier and send the list directly to them.',
    shareSupplierPick: 'Choose a supplier',
    shareSupplierNoContact: 'This supplier has no phone number or email.',
    shareSupplierEmpty: 'Add a supplier in the Suppliers section first.',
    shareReturnTitle: 'Share the return list',
    shareReturnHeader: (date) => `Return list - ${date}`,
    shareBrand: 'Send to a brand contact',
    shareBrandHint: 'Pick a saved brand contact and send the list directly to them.',
    shareBrandPick: 'Choose a brand contact',
    shareBrandNoContact: 'This brand contact has no phone number or email.',
    shareBrandEmpty: 'Add a brand contact in the Brands section first.',
    shareCopied: 'The list was copied to the clipboard.',
    shareFailed: 'The list could not be shared. Please try again.',
    back: 'Back',
    shareHeader: (date) => `Missing list - ${date}`,
    productsCardTitle: 'Products',
    productsCardText: 'Your business product catalog, saved with photos and barcodes.',
    productsTitle: 'Products',
    productsSubtitle: 'Add saved products to the missing and return lists with one tap.',
    productNew: 'New product',
    productNewTitle: 'New product',
    productEditTitle: 'Edit product',
    productEmptyTitle: 'No products yet',
    productEmptyText: 'The owner adds products here. Saved products can be quickly added to the missing and return lists.',
    productBarcode: 'Barcode number',
    productBarcodeHint: 'Optional. The same barcode cannot be saved to two products.',
    productBarcodeTaken: 'This barcode is already saved to another product.',
    productSave: 'Save',
    productSaving: 'Saving...',
    productEditAction: 'Edit',
    productDeleteAction: 'Delete',
    productDeleteConfirm: 'Delete this product?',
    productDeleteError: 'The product could not be deleted. Please try again.',
    productReadOnlyHint: 'Only the owner can add or edit products.',
    productPickerButton: 'Pick from products',
    productPickerTitle: 'Pick a product',
    productPickerSearch: 'Search by name or barcode',
    productPickerNoMatch: 'No products match your search.',
    productPickerEmpty: 'No products saved yet. You can add them in the Products section.',
    productPickerChoose: 'Choose quantity and unit',
    productPickerAdd: 'Add to list',
    productPickerAdding: 'Adding...',
    employeesCardTitle: 'My employees',
    employeesCardText: 'See connected employees and manage the pairing code.',
    employeesTitle: 'My employees',
    employeesListTitle: 'Connected employees',
    employeesEmptyTitle: 'No connected employees yet',
    employeesEmptyText: 'Share the 10-digit code below with your employees. Everyone who enters it appears here.',
    employeesSearch: 'Search employees',
    employeesNoMatch: 'No employees match your search.',
    employeeLastSeen: (time) => `Last seen: ${time}`,
    employeeRemoveAction: 'Remove employee',
    employeeRemoveConfirm: 'Remove this employee from the list?',
    accessViewOnly: 'View and follow only',
    accessViewOnlyHint: 'Can see the lists. Cannot add, edit, delete, or approve.',
    itemLastAdded: (actor, time) => `Added by ${actor} · ${time}`,
    itemLastChanged: (actor, time) => `Quantity changed by ${actor} · ${time}`,
    orderMissingWarning: 'This order has items that arrived missing',
    orderStatusStamp: (actor, time) => `${actor} updated the status · ${time}`,
    supplierReadOnlyHint: 'Only the owner can add, edit, or delete suppliers.',
    stockCardTitle: 'Stock tracking',
    stockCardText: 'Track stock by product name, quantity, and unit.',
    stocksTitle: 'Stock tracking',
    stockNew: 'New product',
    stockNewTitle: 'New product',
    stockEditTitle: 'Edit product',
    stockEmptyTitle: 'No stock products yet',
    stockEmptyText: 'Start by adding a product name, quantity, and unit.',
    stockName: 'Product name',
    stockQuantity: 'Quantity',
    stockUnit: 'Unit',
    stockNameRequired: 'A product name is required.',
    stockQuantityInvalid: 'Quantity must be a whole number of 1 or more.',
    stockSave: 'Save',
    stockSaving: 'Saving...',
    stockCancel: 'Cancel',
    stockDeleteConfirm: 'Delete this product?',
    stockDeleteYes: 'Yes, delete',
    stockDeleteError: 'The product could not be deleted. Please try again.',
    stockEditAction: 'Edit',
    stockDeleteAction: 'Delete product',
    stockReadOnlyHint: 'Only the owner can add, edit, or delete stock entries.',
    brandCardTitle: 'Brands',
    brandCardText: 'Manage brands, their contacts, and how to reach them.',
    brandsTitle: 'Brands',
    brandNew: 'New brand',
    brandNewTitle: 'New brand',
    brandEditTitle: 'Edit brand',
    brandEmptyTitle: 'No brands yet',
    brandEmptyText: 'Start by adding a brand, a contact, a phone number, and an email.',
    brandName: 'Brand name',
    brandContact: 'Contact / person in charge',
    brandPhone: 'Phone',
    brandEmail: 'Email',
    brandNameRequired: 'A brand name is required.',
    brandEmailInvalid: 'Enter a valid email address.',
    brandSave: 'Save',
    brandSaving: 'Saving...',
    brandCancel: 'Cancel',
    brandDeleteConfirm: 'Delete this brand?',
    brandDeleteYes: 'Yes, delete',
    brandDeleteError: 'The brand could not be deleted. Please try again.',
    brandEditAction: 'Edit',
    brandDeleteAction: 'Delete brand',
    brandReadOnlyHint: 'Only the owner can add, edit, or delete brands.',
    purchasesCardTitle: 'Purchases',
    purchasesCardText: 'Upload an invoice photo or PDF to see unit price, quantity, and the change rate.',
    purchasesTitle: 'Purchases',
    purchasesUpload: 'Upload invoice',
    purchasesScanning: 'Scanning the invoice...',
    purchasesEmptyTitle: 'No purchases yet',
    purchasesEmptyText: 'Upload a PDF or JPG/PNG to extract the product name, unit purchase price, and quantity.',
    purchasesName: 'Product',
    purchasesQuantity: 'Quantity',
    purchasesPrice: 'Unit purchase price',
    purchasesChange: 'Change',
    purchasesFirst: 'First price',
    purchasesPrevious: 'Previous purchase',
    purchasesSave: 'Save',
    purchasesSaving: 'Saving...',
    purchasesCancel: 'Cancel',
    purchasesNoLines: 'No product lines were found in this file.',
    purchasesReadError: 'The file could not be read. Try a PDF or JPG/PNG.',
    purchasesTooLarge: 'The file is too large. Choose an invoice under 12 MB.',
    purchasesChartTitle: 'Price history',
    purchasesChartPick: 'Choose a product',
    purchasesChartEmpty: 'A line chart needs at least two purchases of the same product.',
    purchasesCompareTitle: 'Price comparison',
    purchasesReadOnlyHint: 'Only the owner can upload purchase invoices.',
    purchasesDeleteAction: 'Delete purchase',
    purchasesDeleteConfirm: 'Delete this purchase?',
    purchasesDeleteYes: 'Yes, delete',
    purchasesAddLine: 'Add line',
    purchasesPriceRequired: 'Enter the unit price.',
  },
};
