import https from 'https';

const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const adminEmail = process.env.ADMIN_EMAIL || 'admin@kindleah.org.za';
const adminPassword = process.env.ADMIN_PASSWORD || 'ChangeMeAdmin001!';
const adminUsername = process.env.ADMIN_USERNAME || 'admin';

if (!serviceKey || !supabaseUrl) {
  console.error('Missing SUPABASE_SERVICE_ROLE_KEY and/or EXPO_PUBLIC_SUPABASE_URL.');
  process.exit(1);
}

const { hostname, pathname } = new URL(supabaseUrl);

function request(method, path, body) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const opts = {
      hostname,
      path: `${pathname.replace(/\/$/, '')}${path}`,
      method,
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        apikey: serviceKey,
        'Content-Type': 'application/json',
        ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
      },
    };

    const req = https.request(opts, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(data || '{}') }));
    });

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

let userId;
const create = await request('POST', '/auth/v1/admin/users', {
  email: adminEmail,
  password: adminPassword,
  email_confirm: true,
  user_metadata: { full_name: 'Admin', username: adminUsername, role: 'admin' },
});

if (create.status === 200 || create.status === 201) {
  userId = create.body.id;
} else if (create.body.msg?.includes('already') || create.body.code === 'email_exists' || create.status === 422) {
  const list = await request('GET', '/auth/v1/admin/users?page=1&per_page=1000');
  const found = list.body.users?.find((user) => user.email === adminEmail);
  if (!found) {
    console.error('Admin user not found.');
    process.exit(1);
  }
  userId = found.id;
  await request('PUT', `/auth/v1/admin/users/${userId}`, { password: adminPassword });
} else {
  console.error('Failed to create Admin:', create.status, create.body);
  process.exit(1);
}

const profileBody = {
  id: userId,
  role: 'admin',
  username: adminUsername,
  full_name: 'Admin',
  email: adminEmail,
};

const profile = await request('POST', '/rest/v1/profiles', profileBody);
if (profile.status !== 200 && profile.status !== 201) {
  await request('PATCH', `/rest/v1/profiles?id=eq.${userId}`, profileBody);
}

console.log('\nAdmin account ready:');
console.log(`  Email   : ${adminEmail}`);
console.log(`  Username: ${adminUsername}`);
console.log('  Role    : admin');
console.log(`  User ID : ${userId}`);
