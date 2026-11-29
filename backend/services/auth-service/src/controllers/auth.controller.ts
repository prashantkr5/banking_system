import { Request, Response } from 'express';
import { AuthService } from '../services/auth.service.js';
import { ApiResponse, UnauthorizedError } from '@banking/shared';

export class AuthController {
  constructor(private readonly authService: AuthService = new AuthService()) {}

  register = async (req: Request, res: Response): Promise<void> => {
    const { email, password, role } = req.body;
    const result = await this.authService.register(email, password, role);

    const response: ApiResponse = {
      success: true,
      message: 'User registered successfully',
      data: result,
    };
    res.status(201).json(response);
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const { email, password } = req.body;
    const result = await this.authService.login(email, password);

    const response: ApiResponse = {
      success: true,
      message: 'Login successful',
      data: result,
    };
    res.status(200).json(response);
  };

  refreshToken = async (req: Request, res: Response): Promise<void> => {
    const { refreshToken } = req.body;
    const tokens = await this.authService.refreshToken(refreshToken);

    const response: ApiResponse = {
      success: true,
      message: 'Tokens refreshed successfully',
      data: { tokens },
    };
    res.status(200).json(response);
  };

  logout = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Unauthorized');
    }
    const { refreshToken } = req.body;
    const result = await this.authService.logout(req.user.userId, refreshToken);

    const response: ApiResponse = {
      success: true,
      message: result.message,
    };
    res.status(200).json(response);
  };

  getMe = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Unauthorized');
    }
    const profile = await this.authService.getProfile(req.user.userId);

    const response: ApiResponse = {
      success: true,
      data: { user: profile },
    };
    res.status(200).json(response);
  };

  validateToken = async (req: Request, res: Response): Promise<void> => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Missing Bearer token');
    }
    const token = authHeader.split(' ')[1]!;
    const user = this.authService.validateAccessToken(token);

    const response: ApiResponse = {
      success: true,
      data: { user },
    };
    res.status(200).json(response);
  };
}
