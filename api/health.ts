export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.status(200).json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    resendConfigured: !!process.env.RESEND_API_KEY 
  });
}
