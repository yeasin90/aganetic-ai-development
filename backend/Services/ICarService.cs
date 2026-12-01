using backend.Models;

namespace backend.Services;

public interface ICarService
{
    IReadOnlyList<Car> GetAll();

    IReadOnlyList<Car> GetByStatus(string status);

    IReadOnlyList<Car> GetByMakeStartingWith(string letter);

    Car? UpdateStatus(int id, string status);
}
