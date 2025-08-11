import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export const AuthTest = (): JSX.Element => {
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const addResult = (test: string, result: any, success: boolean) => {
    setResults(prev => [...prev, { test, result, success, timestamp: new Date().toLocaleTimeString() }]);
  };

  const testAPI = async () => {
    setLoading(true);
    setResults([]);

    try {
      // Test 1: Health Check
      console.log('Testing health endpoint...');
      const healthResponse = await fetch('/api/health');
      const healthData = await healthResponse.json();
      addResult('Health Check', healthData, healthResponse.ok);

      // Test 2: Registration
      console.log('Testing registration...');
      const registerData = {
        fullName: 'Test User ' + Date.now(),
        email: `test${Date.now()}@example.com`,
        password: 'password123'
      };

      const registerResponse = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registerData)
      });
      const registerResult = await registerResponse.json();
      addResult('Registration', registerResult, registerResponse.ok);

      if (registerResult.success && registerResult.data?.token) {
        const token = registerResult.data.token;

        // Test 3: Get User Profile
        console.log('Testing protected route...');
        const profileResponse = await fetch('/api/auth/me', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const profileResult = await profileResponse.json();
        addResult('Get Profile', profileResult, profileResponse.ok);

        // Test 4: Login
        console.log('Testing login...');
        const loginResponse = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            identifier: registerData.email,
            password: registerData.password
          })
        });
        const loginResult = await loginResponse.json();
        addResult('Login', loginResult, loginResponse.ok);
      }

    } catch (error: any) {
      addResult('Error', error.message, false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-gray-50 p-4">
      <div className="max-w-4xl mx-auto">
        <Card className="mb-6">
          <CardHeader>
            <h1 className="text-2xl font-bold">🧪 Authentication API Test</h1>
            <p className="text-gray-600">Test backend autentikasi FuelFriend</p>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={testAPI} 
              disabled={loading}
              className="w-full bg-green-500 hover:bg-green-600"
            >
              {loading ? 'Testing...' : 'Start API Test'}
            </Button>
          </CardContent>
        </Card>

        <div className="space-y-4">
          {results.map((result, index) => (
            <Card key={index} className={`${result.success ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
              <CardContent className="pt-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold">{result.test}</h3>
                  <span className={`px-2 py-1 rounded text-sm ${result.success ? 'bg-green-500 text-white' : 'bg-red-500 text-white'}`}>
                    {result.success ? '✅ Success' : '❌ Failed'}
                  </span>
                </div>
                <div className="text-xs text-gray-500 mb-2">{result.timestamp}</div>
                <pre className="bg-white p-3 rounded text-xs overflow-auto max-h-40">
                  {JSON.stringify(result.result, null, 2)}
                </pre>
              </CardContent>
            </Card>
          ))}
        </div>

        {results.length === 0 && !loading && (
          <Card>
            <CardContent className="pt-6 text-center text-gray-500">
              Click "Start API Test" untuk menguji semua endpoint autentikasi
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};