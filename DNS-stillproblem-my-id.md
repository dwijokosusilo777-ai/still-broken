# DNS stillproblem.my.id → GitHub Pages

Domain dibeli Joko di Rumahweb 12 Des 2026, Rp11.099 via QRIS.
Repo: https://github.com/dwijokosusilo777-ai/still-broken (file CNAME sudah terpasang).

## Langkah di Rumahweb (browser task / Joko)

1. Login Rumahweb → menu Domain → stillproblem.my.id → Kelola Domain / DNS Management.
2. Hapus record A/CNAME bawaan yang mengarah ke parking page bila ada.
3. Tambahkan 4 record A untuk host `@` (kosong/root):
   - A `@` → 185.199.108.153
   - A `@` → 185.199.109.153
   - A `@` → 185.199.110.153
   - A `@` → 185.199.111.153
4. Tambahkan 1 record CNAME:
   - CNAME `www` → dwijokosusilo777-ai.github.io
5. TTL biarkan bawaan (atau 3600). Simpan.
6. Tunggu propagasi DNS (menit sampai beberapa jam), lalu di GitHub repo
   Settings → Pages pastikan Custom domain = stillproblem.my.id dan
   centang Enforce HTTPS setelah sertifikat tersedia.
