import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';
import { getCurrent, getDay } from './weewxAPI';

// Mock axios
vi.mock('axios');

describe('weewxAPI', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should fetch and return parsed JSON data', async () => {
        const mockData = { current: { outTemp: 20 } };
        // Weewx often returns JSON as a string if content-type is wrong, so we simulate that
        axios.get.mockResolvedValue({ data: JSON.stringify(mockData) });

        const result = await getCurrent();
        expect(result).toEqual(mockData);
        expect(axios.get).toHaveBeenCalledWith(expect.stringContaining('/current.json'), expect.anything());
    });

    it('should return data as-is if it is already an object', async () => {
        const mockData = { current: { outTemp: 20 } };
        axios.get.mockResolvedValue({ data: mockData });

        const result = await getCurrent();
        expect(result).toEqual(mockData);
    });

    it('should throw a specific error with filename when 404 occurs', async () => {
        const errorMessage = 'Request failed with status code 404';
        axios.get.mockRejectedValue({
            message: errorMessage,
            response: { status: 404 }
        });

        await expect(getCurrent()).rejects.toThrow('Error cargando /current.json (404)');
    });

    it('should throw an error if JSON is malformed', async () => {
        axios.get.mockResolvedValue({ data: "{ invalid json " });

        await expect(getCurrent()).rejects.toThrow('Error de formato JSON en /current.json');
    });

    it('should throw an error if data is empty', async () => {
        axios.get.mockResolvedValue({ data: null });

        await expect(getCurrent()).rejects.toThrow('Datos vacíos en /current.json');
    });
});
