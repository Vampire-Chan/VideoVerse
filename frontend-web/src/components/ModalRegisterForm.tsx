import React, { useState } from 'react';
import { Form, Button, Alert } from 'react-bootstrap';
import { register } from '../services/authService';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

interface ModalRegisterFormProps {
    onSuccess: () => void;
    onSwitchToLogin: () => void;
}

const ModalRegisterForm: React.FC<ModalRegisterFormProps> = ({ onSuccess, onSwitchToLogin }) => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { redirectPath, login } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const response = await register({ username, email, password });
      login(response.data.token);
      onSuccess();
      window.location.href = redirectPath || '/';
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to register');
    }
  };

  return (
    <Form onSubmit={handleSubmit}>
      {error && <Alert variant="danger">{error}</Alert>}
      <Form.Group className="mb-3" controlId="registerUsername">
        <Form.Label>Username</Form.Label>
        <Form.Control
          type="text"
          placeholder="Enter username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />
      </Form.Group>

      <Form.Group className="mb-3" controlId="registerEmail">
        <Form.Label>Email address</Form.Label>
        <Form.Control
          type="email"
          placeholder="Enter email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </Form.Group>

      <Form.Group className="mb-3" controlId="registerPassword">
        <Form.Label>Password</Form.Label>
        <Form.Control
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </Form.Group>
      <Button variant="primary" type="submit" className="w-100 mb-3">
        Register
      </Button>
      
      <div className="position-relative my-3">
        <hr />
        <span className="position-absolute top-50 start-50 translate-middle bg-body px-2 text-muted">
          or
        </span>
      </div>

      <Button
        variant="outline-secondary"
        className="w-100 d-flex align-items-center justify-content-center gap-2"
        onClick={() => {
          window.location.href = `${api.defaults.baseURL}/auth/github`;
        }}
      >
        <i className="bi bi-github"></i>
        Continue with GitHub
      </Button>
      
      <div className="text-center mt-3">
        <span>Already have an account? </span>
        <Button variant="link" onClick={onSwitchToLogin}>Login</Button>
      </div>
    </Form>
  );
};

export default ModalRegisterForm;
